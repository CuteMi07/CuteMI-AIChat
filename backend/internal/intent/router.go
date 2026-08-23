package intent

import (
	"strings"
)

type Kind string

const (
	Chat    Kind = "chat"
	Recall  Kind = "recall"
	Search  Kind = "search"
	Vision  Kind = "vision"
	Remember Kind = "remember"
)

type Result struct {
	Kind       Kind
	WebSearch  bool
	ForceRecall bool
}

func Route(text string, hasImages bool, webSearchOpt bool) Result {
	t := strings.ToLower(strings.TrimSpace(text))

	if hasImages {
		return Result{Kind: Vision, WebSearch: webSearchOpt}
	}

	if matchAny(t, []string{"记住", "别忘了", "remember this", "don't forget"}) {
		return Result{Kind: Remember, WebSearch: false}
	}

	if webSearchOpt || matchAny(t, []string{
		"查一下", "搜索", "搜一下", "联网", "最新", "今天天气", "weather", "news", "search for",
		"帮我查", "look up", "google",
	}) {
		return Result{Kind: Search, WebSearch: true}
	}

	if matchAny(t, []string{"记得", "之前", "上次", "还记得", "remember when", "last time", "我们聊过"}) {
		return Result{Kind: Recall, ForceRecall: true}
	}

	return Result{Kind: Chat}
}

func matchAny(text string, patterns []string) bool {
	for _, p := range patterns {
		if strings.Contains(text, strings.ToLower(p)) {
			return true
		}
	}
	return false
}
