package middleware

import (
	"context"
	"net/http"
)

type ctxKey string

const deviceKey ctxKey = "device_id"

func DeviceID(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		id := r.Header.Get("X-Device-ID")
		if id == "" {
			http.Error(w, "missing X-Device-ID", http.StatusUnauthorized)
			return
		}
		ctx := context.WithValue(r.Context(), deviceKey, id)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func GetDeviceID(ctx context.Context) string {
	v, _ := ctx.Value(deviceKey).(string)
	return v
}
