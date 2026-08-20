# CuteMI AI Chat PRD v0.2

## 目标
按设计稿还原 AI Agent 手机 App：首页、对话、侧栏占位。第一版 Axios 走 Mock，生图用仓库内猫窝图。

## 已锁定
- Expo + TypeScript + Expo Router
- NativeWind 2 风格配置 + Tailwind CSS 3
- Axios Mock；GSAP 首页 Robot 呼吸
- 侧栏为独立一页（左滑进入），含语言切换占位
- 中英双语；iOS 用 SF Pro / PingFang SC（系统苹果字体）
- 设计基准 390 宽，padding / 字号 / Robot 尺寸随屏宽缩放

## 屏
1. `index` 首页 AI Agent
2. `chat` 对话（无入参展示稿上示例；从首页发送则先出用户气泡再 Mock 回复）
3. `menu` 侧栏占位：新对话 / 历史 / 设置 / 语言

## 不做（本期）
真实模型 API、登录支付、语音识别、相册上传。
