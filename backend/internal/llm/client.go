package llm

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/httpclient"
)

type ContentPart struct {
	Type     string    `json:"type"`
	Text     string    `json:"text,omitempty"`
	ImageURL *ImageURL `json:"image_url,omitempty"`
}

type ImageURL struct {
	URL string `json:"url"`
}

type Message struct {
	Role    string      `json:"role"`
	Content interface{} `json:"content"`
}

type Client struct {
	baseURL         string
	apiKey          string
	model           string
	embeddingModel  string
	http            *http.Client
}

func New(baseURL, apiKey, model, embeddingModel string) *Client {
	return &Client{
		baseURL:        strings.TrimRight(baseURL, "/"),
		apiKey:         apiKey,
		model:          model,
		embeddingModel: embeddingModel,
		http:           httpclient.New(120 * time.Second),
	}
}

func (c *Client) Enabled() bool {
	return c.apiKey != ""
}

func TextMessage(role, text string) Message {
	return Message{Role: role, Content: text}
}

func VisionMessage(role, text string, imageURLs []string) Message {
	parts := []ContentPart{{Type: "text", Text: text}}
	for _, u := range imageURLs {
		parts = append(parts, ContentPart{Type: "image_url", ImageURL: &ImageURL{URL: u}})
	}
	return Message{Role: role, Content: parts}
}

type streamReq struct {
	Model    string    `json:"model"`
	Messages []Message `json:"messages"`
	Stream   bool      `json:"stream"`
}

type completeReq struct {
	Model    string    `json:"model"`
	Messages []Message `json:"messages"`
	Stream   bool      `json:"stream"`
}

type completeResp struct {
	Choices []struct {
		Message struct {
			Content string `json:"content"`
		} `json:"message"`
	} `json:"choices"`
}

type streamChunk struct {
	Choices []struct {
		Delta struct {
			Content string `json:"content"`
		} `json:"delta"`
	} `json:"choices"`
}

type embedReq struct {
	Model string   `json:"model"`
	Input []string `json:"input"`
}

type embedResp struct {
	Data []struct {
		Embedding []float64 `json:"embedding"`
	} `json:"data"`
}

func (c *Client) StreamChat(ctx context.Context, messages []Message, onDelta func(string) error) (string, error) {
	if !c.Enabled() {
		return c.mockStream(ctx, messages, onDelta)
	}
	return c.stream(ctx, messages, onDelta)
}

func (c *Client) stream(ctx context.Context, messages []Message, onDelta func(string) error) (string, error) {
	body, _ := json.Marshal(streamReq{Model: c.model, Messages: messages, Stream: true})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+c.apiKey)

	resp, err := c.http.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		raw, _ := io.ReadAll(resp.Body)
		return "", fmt.Errorf("llm error %d: %s", resp.StatusCode, string(raw))
	}

	var full strings.Builder
	reader := bufio.NewReader(resp.Body)
	for {
		line, err := reader.ReadString('\n')
		if err != nil {
			if err == io.EOF {
				break
			}
			return full.String(), err
		}
		line = strings.TrimSpace(line)
		if line == "" || !strings.HasPrefix(line, "data:") {
			continue
		}
		data := strings.TrimSpace(strings.TrimPrefix(line, "data:"))
		if data == "[DONE]" {
			break
		}
		var chunk streamChunk
		if err := json.Unmarshal([]byte(data), &chunk); err != nil {
			continue
		}
		if len(chunk.Choices) == 0 {
			continue
		}
		part := chunk.Choices[0].Delta.Content
		if part == "" {
			continue
		}
		full.WriteString(part)
		if err := onDelta(part); err != nil {
			return full.String(), err
		}
	}
	return full.String(), nil
}

func (c *Client) Complete(ctx context.Context, messages []Message) (string, error) {
	if !c.Enabled() {
		return "Summary unavailable without LLM_API_KEY.", nil
	}
	body, _ := json.Marshal(completeReq{Model: c.model, Messages: messages, Stream: false})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+c.apiKey)

	resp, err := c.http.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 400 {
		return "", fmt.Errorf("llm error %d: %s", resp.StatusCode, string(raw))
	}
	var parsed completeResp
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return "", err
	}
	if len(parsed.Choices) == 0 {
		return "", nil
	}
	return parsed.Choices[0].Message.Content, nil
}

func (c *Client) Embed(ctx context.Context, texts []string) ([][]float64, error) {
	if !c.Enabled() || len(texts) == 0 {
		return mockEmbeddings(texts), nil
	}
	body, _ := json.Marshal(embedReq{Model: c.embeddingModel, Input: texts})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/embeddings", bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+c.apiKey)

	resp, err := c.http.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("embed error %d: %s", resp.StatusCode, string(raw))
	}
	var parsed embedResp
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return nil, err
	}
	out := make([][]float64, len(parsed.Data))
	for i, d := range parsed.Data {
		out[i] = d.Embedding
	}
	return out, nil
}

func mockEmbeddings(texts []string) [][]float64 {
	out := make([][]float64, len(texts))
	for i, t := range texts {
		out[i] = hashEmbed(t, 64)
	}
	return out
}

func hashEmbed(text string, dim int) []float64 {
	vec := make([]float64, dim)
	for i, r := range text {
		vec[i%dim] += float64(r) / 255.0
	}
	var norm float64
	for _, v := range vec {
		norm += v * v
	}
	if norm > 0 {
		n := mathSqrt(norm)
		for i := range vec {
			vec[i] /= n
		}
	}
	return vec
}

func mathSqrt(x float64) float64 {
	if x <= 0 {
		return 0
	}
	z := x
	for i := 0; i < 10; i++ {
		z -= (z*z - x) / (2 * z)
	}
	return z
}

func (c *Client) mockStream(ctx context.Context, messages []Message, onDelta func(string) error) (string, error) {
	user := lastUserText(messages)
	text := mockReply(user)
	var full strings.Builder
	for _, r := range text {
		select {
		case <-ctx.Done():
			return full.String(), ctx.Err()
		default:
		}
		ch := string(r)
		full.WriteString(ch)
		if err := onDelta(ch); err != nil {
			return full.String(), err
		}
		time.Sleep(16 * time.Millisecond)
	}
	return full.String(), nil
}

func lastUserText(messages []Message) string {
	for i := len(messages) - 1; i >= 0; i-- {
		if messages[i].Role != "user" {
			continue
		}
		switch v := messages[i].Content.(type) {
		case string:
			return v
		}
	}
	return ""
}

func mockReply(user string) string {
	lower := strings.ToLower(user)
	if strings.Contains(lower, "海报") || strings.Contains(lower, "poster") {
		return "## Cat Homes Poster\n\nI've prepared a **pastel poster mock** for you.\n\n- Theme: Love in Leisure\n- Style: soft pink & blue gradient"
	}
	if strings.Contains(lower, "猫") || strings.Contains(lower, "cat") {
		return "## Sleeping Cat\n\n1. A fluffy cat on a **pastel cushion**\n2. Warm afternoon light\n3. Pink-purple CuteMI tones"
	}
	if strings.Contains(lower, "天气") || strings.Contains(lower, "weather") {
		return "## Weather (demo)\n\nBased on search: **sunny, ~25°C**.\n\n_Set `TAVILY_API_KEY` for live results._"
	}
	return fmt.Sprintf("## CuteMI\n\n> %s\n\nMemory + search are active. Set server keys for full LLM/search.", strings.TrimSpace(user))
}
