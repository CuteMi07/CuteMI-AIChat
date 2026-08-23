package httpclient

import (
	"net/http"
	"time"
)

// New returns a client that honors HTTP_PROXY / HTTPS_PROXY from the environment.
func New(timeout time.Duration) *http.Client {
	return &http.Client{
		Timeout: timeout,
		Transport: &http.Transport{
			Proxy: http.ProxyFromEnvironment,
		},
	}
}
