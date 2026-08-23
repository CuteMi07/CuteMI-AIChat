FROM golang:1.22-alpine AS builder
WORKDIR /src
RUN apk add --no-cache git ca-certificates
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-s -w" -o /cutemi-server ./cmd/server

FROM alpine:3.20
RUN apk add --no-cache ca-certificates tzdata
WORKDIR /app
RUN mkdir -p data uploads
COPY --from=builder /cutemi-server /app/cutemi-server
ENV PORT=8003
ENV DATABASE_PATH=/app/data/cutemi.db
ENV UPLOAD_DIR=/app/uploads
EXPOSE 8003
CMD ["/app/cutemi-server"]
