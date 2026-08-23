package search

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/httpclient"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/model"
)

type Client struct {
	apiKey string
	http   *http.Client
}

func New(apiKey string) *Client {
	return &Client{apiKey: apiKey, http: httpclient.New(30 * time.Second)}
}

func (c *Client) Enabled() bool {
	return c.apiKey != ""
}

type tavilyReq struct {
	Query string `json:"query"`
}

type tavilyResp struct {
	Results []struct {
		Title   string `json:"title"`
		URL     string `json:"url"`
		Content string `json:"content"`
	} `json:"results"`
}

func (c *Client) Search(ctx context.Context, query string) ([]model.SearchSource, string, error) {
	if !c.Enabled() {
		return mockSearch(query), formatSources(mockSearch(query)), nil
	}

	body, _ := json.Marshal(tavilyReq{Query: query})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.tavily.com/search", bytes.NewReader(body))
	if err != nil {
		return nil, "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+c.apiKey)

	resp, err := c.http.Do(req)
	if err != nil {
		return nil, "", err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 400 {
		return nil, "", fmt.Errorf("tavily %d: %s", resp.StatusCode, string(raw))
	}

	var parsed tavilyResp
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return nil, "", err
	}

	var sources []model.SearchSource
	for _, r := range parsed.Results {
		if len(sources) >= 5 {
			break
		}
		sources = append(sources, model.SearchSource{
			Title:   r.Title,
			URL:     r.URL,
			Snippet: truncate(r.Content, 150),
		})
	}
	return sources, formatSources(sources), nil
}

func formatSources(sources []model.SearchSource) string {
	if len(sources) == 0 {
		return ""
	}
	var parts []string
	for i, s := range sources {
		parts = append(parts, fmt.Sprintf("%d. %s — %s\n%s", i+1, s.Title, s.URL, s.Snippet))
	}
	return "[Web search results]\n" + strings.Join(parts, "\n")
}

func truncate(s string, n int) string {
	s = strings.TrimSpace(s)
	if len(s) <= n {
		return s
	}
	return s[:n] + "…"
}

func mockSearch(query string) []model.SearchSource {
	q := strings.ToLower(query)
	if strings.Contains(q, "天气") || strings.Contains(q, "weather") {
		return []model.SearchSource{
			{Title: "Weather demo (mock)", URL: "https://example.com/weather", Snippet: "Beijing: sunny, 25°C. Enable TAVILY_API_KEY for live search."},
		}
	}
	return []model.SearchSource{
		{Title: "Search demo (mock)", URL: "https://example.com/search", Snippet: fmt.Sprintf("Mock results for: %s. Set TAVILY_API_KEY for live web search.", query)},
	}
}
