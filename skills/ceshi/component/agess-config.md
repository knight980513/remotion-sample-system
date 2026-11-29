# OpenAI-Compatible API Configuration Skill

## 概述

此技能提供指导，帮助用户在 Opencode 中配置 OpenAI-Compatible API 提供商的通用指南。

## 核心概念

### OpenAI-Compatible APIs

OpenAI-Compatible API 指的是遵循 OpenAI API 规范的任何第三方 API 提供商。

这些 API 通常具有以下特点：
- 相同的端点路径（`/v1`）
- 兼容的请求格式
- 支持相同的大多数 OpenAI 模型
- 可以直接在大多数 OpenAI 客户端中使用

### Agnes Models

Agnes 是 OpenAI-Compatible API 提供商，提供多种文本生成模型。

## 配置步骤

### 1. 访问 Opencode 设置

1. 打开 Opencode 应用程序
2. 导航到 **设置** 或 **配置** 面板
3. 查找 **API 提供商**、**模型** 或 **AI 服务** 部分

### 2. 添加新的 API 提供商

1. 点击 **添加新的提供商** 或 **添加新的模型**
2. 选择 **OpenAI-Compatible** 提供商类型

### 3. 配置 API 设置

在打开的配置面板中，输入以下信息：

| 参数 | 示例值 | 说明 |
|------|--------|------|
| **提供商名称** | `Agnes Models` | 提供商的可读名称 |
| **API 类型** | `OpenAI-Compatible` | 固定值 |
| **API 基础 URL** | `https://apihub.agnes-ai.com/v1` | Agnes API 端点 |
| **API 密钥** | `sk-PNBESoC7ymYJwWmWbAKTxBMw6l3GoIguPFYnmRpmKDlj6hUA` | 您的 API 密钥 |
| **默认模型** | `agnes-2.0-flash` | 要使用的默认模型 |
| **代理/网络设置** | 可选 | 如果需要代理配置 |

### 4. 配置模型

1. **模型列表**：添加要使用的所有 Agnes 模型
   - `agnes-2.0-flash` (推荐)
   - 其他可用模型

2. **模型参数设置**（可选）：
   - **温度**：控制随机性 (0.0-2.0)
   - **最大令牌数**：限制响应长度
   - **顶采采样**：控制生成多样性

### 5. 测试配置

1. **连接测试**：点击 **测试连接** 或 **验证 API**
2. **模型测试**：选择一个模型并进行简单的提示，验证响应
3. **默认模型设置**：确保选择的模型是默认的

## 常用配置模板

### 基础配置

```json
{
  "provider": {
    "name": "Agnes Models",
    "type": "openai-compatible",
    "baseURL": "https://apihub.agnes-ai.com/v1",
    "apiKey": "sk-PNBESoC7ymYJwWmWbAKTxBMw6l3GoIguPFYnmRpmKDlj6hUA",
    "models": ["agnes-2.0-flash"],
    "defaultModel": "agnes-2.0-flash"
  }
}
```

### 高级配置

```json
{
  "provider": {
    "name": "Agnes Models",
    "type": "openai-compatible",
    "baseURL": "https://apihub.agnes-ai.com/v1",
    "apiKey": "sk-PNBESoC7ymYJwWmWbAKTxBMw6l3GoIguPFYnmRpmKDlj6hUA",
    "models": [
      { "name": "agnes-2.0-flash", "contextLength": 8192, "temperature": 0.7 },
      { "name": "agnes-2.0-pro", "contextLength": 16384, "temperature": 0.5 }
    ],
    "defaultModel": "agnes-2.0-flash",
    "maxTokens": 2048,
    "timeout": 60,
    "retryConfig": {
      "maxRetries": 3,
      "retryDelay": 1000
    }
  }
}
```

## 问题排查

### 1. 连接错误

**症状**：无法连接到 API

**解决方案**：
1. 验证 API 密钥是否正确
2. 检查网络连接是否正常
3. 确认 API 基础 URL 是否正确：`https://apihub.agnes-ai.com/v1`
4. 确认没有防火墙或安全软件阻止连接

### 2. 模型不可用

**症状**：在 Opencode 中看不到 Agnes 模型

**解决方案**：
1. 确认模型是否已添加至模型列表
2. 验证模型名称是否匹配：`agnes-2.0-flash`
3. 检查模型是否有权限访问
4. 确认默认模型设置正确

### 3. API 密钥错误

**症状**：认证失败或权限不足

**解决方案**：
1. 验证 API 密钥的有效性
2. 检查密钥是否有权限访问所选模型
3. 如果密钥无效，可能需要联系 Agnes 支持团队
4. 确认没有在密钥中包含不必要的空格

### 4. 超时问题

**症状**：请求超时

**解决方案**：
1. 增加超时设置
2. 检查网络连接质量
3. 如果可能，切换到其他 Agnes API 节点
4. 减少请求频率

## 最佳实践

### 1. 安全管理

- **保护 API 密钥**：不要将其提交到公开仓库或共享
- **定期轮换**：建议定期更新 API 密钥
- **权限控制**：只授予必要的权限

### 2. 性能优化

- **批量请求**：对于多轮对话，考虑使用批量请求
- **缓存响应**：缓存常见响应的部分内容
- **智能路由**：根据负载和延迟选择最佳 API 节点

### 3. 监控与日志

- **API 调用日志**：记录所有 API 调用
- **错误跟踪**：跟踪和分析所有错误
- **性能监控**：监控响应时间和成功率

## 常见问题

### Q1：为什么要使用 OpenAI-Compatible API？

**A**：
- **兼容性**：与大多数 OpenAI 客户端和工具兼容
- **灵活性**：可以轻松切换到其他 OpenAI-Compatible 提供商
- **学习成本低**：开发人员已经熟悉 OpenAI API 规范
- **模型统一**：统一管理多个 AI 模型

### Q2：Agnes 与 OpenAI 的区别是什么？

**A**：
- **Agnes**：专注于特定市场的 AI 提供商，可能有特定的定价策略
- **OpenAI**：全球性的大公司，可能价格更高但服务更全面
- **Agnes** 可能在特定任务上表现更好
- **OpenAI** 可能有更广泛的模型生态系统

### Q3: 如何选择合适的模型？

**A**：
1. **根据任务选择**：文本生成、聊天、总结等
2. **根据预算选择**：不同模型可能有不同的计费方式
3. **根据性能选择**：测试不同模型的响应速度和质量
4. **根据上下文长度选择**：根据您的输入长度需求选择

## 故障排除快速指南

| 症状 | 可能原因 | 解决方法 |
|------|----------|----------|
| 连接失败 | API 密钥错误/网络问题 | 检查密钥和网络连接 |
| 模型不可用 | 模型未添加/名称错误 | 确认模型配置 |
| 响应超时 | 网络延迟/服务器繁忙 | 增加超时或重试 |
| 认证失败 | 密钥权限不足 | 检查密钥权限 |

## 总结

配置 Agnes OpenAI-Compatible API 需要以下步骤：

1. **添加提供商**：选择 OpenAI-Compatible 类型
2. **配置 API 设置**：设置 URL、密钥和模型
3. **测试连接**：验证 API 可用性
4. **选择模型**：添加并配置要使用的模型
5. **优化设置**：根据需要调整参数

遵循此指南，您将能够成功配置 Opencode 以使用 Agnes 模型进行 AI 聊天和文本生成任务。

> **提示**：如果在配置过程中遇到任何问题，请检查您的 API 密钥的有效性，确保网络连接正常，并验证所有配置参数是否正确。

