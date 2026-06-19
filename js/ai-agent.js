/**
 * AI Agent - 通信层
 * 使用 OpenAI 兼容格式调用 DeepSeek API，支持流式输出（SSE）
 */

const AIAgent = {
  // 默认配置
  getConfig() {
    return {
      baseUrl: localStorage.getItem('ai_base_url') || '',
      apiKey: localStorage.getItem('ai_api_key') || '',
    };
  },

  // 保存配置
  setConfig(baseUrl, apiKey) {
    localStorage.setItem('ai_base_url', baseUrl);
    localStorage.setItem('ai_api_key', apiKey);
  },

  // 检查是否已配置
  isConfigured() {
    const cfg = this.getConfig();
    return cfg.baseUrl && cfg.apiKey;
  },

  // 测试连接
  async testConnection(baseUrl, apiKey) {
    try {
      // 清理 URL：去掉末尾斜杠和 /v1 后缀，我们会自动添加
      let url = baseUrl.replace(/\/+$/, '');
      // 如果 URL 不包含 /v1，添加它
      if (!url.endsWith('/v1')) {
        url = url + '/v1';
      }
      const endpoint = url + '/chat/completions';

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            { role: 'user', content: 'Hi' }
          ],
          max_tokens: 5,
          stream: false,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`HTTP ${response.status}: ${text}`);
      }

      const data = await response.json();
      return { success: true, message: '连接成功！API 正常工作。' };
    } catch (err) {
      return { success: false, message: `连接失败: ${err.message}` };
    }
  },

  /**
   * 流式调用 AI
   * @param {Array} messages - 消息列表 [{role: 'system'|'user'|'assistant', content: '...'}]
   * @param {Object} callbacks - 回调函数 {onChunk, onDone, onError}
   * @returns {AbortController} 可用于取消请求
   */
  streamChat(messages, callbacks) {
    const controller = new AbortController();
    const cfg = this.getConfig();

    if (!cfg.baseUrl || !cfg.apiKey) {
      callbacks.onError && callbacks.onError(new Error('请先配置 API Base URL 和 API Key'));
      return controller;
    }

    let url = cfg.baseUrl.replace(/\/+$/, '');
    if (!url.endsWith('/v1')) {
      url = url + '/v1';
    }
    const endpoint = url + '/chat/completions';

    const body = {
      model: 'deepseek-chat',
      messages: messages,
      max_tokens: 2048,
      temperature: 0.7,
      stream: true,
    };

    let fullContent = '';

    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          const text = await response.text();
          throw new Error(`API 请求失败 (${response.status}): ${text}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            callbacks.onDone && callbacks.onDone(fullContent);
            return;
          }

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          // 保留最后一个可能不完整的行
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith('data:')) continue;

            const dataStr = trimmed.slice(5).trim();
            if (dataStr === '[DONE]') {
              callbacks.onDone && callbacks.onDone(fullContent);
              return;
            }

            try {
              const json = JSON.parse(dataStr);
              const delta = json.choices?.[0]?.delta?.content;
              if (delta) {
                fullContent += delta;
                callbacks.onChunk && callbacks.onChunk(delta, fullContent);
              }
            } catch (e) {
              // 跳过无法解析的数据行
            }
          }
        }
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        callbacks.onError && callbacks.onError(err);
      });

    return controller;
  },

  /**
   * 非流式调用 AI（直接返回完整结果）
   */
  async chat(messages) {
    const cfg = this.getConfig();

    if (!cfg.baseUrl || !cfg.apiKey) {
      throw new Error('请先配置 API Base URL 和 API Key');
    }

    let url = cfg.baseUrl.replace(/\/+$/, '');
    if (!url.endsWith('/v1')) {
      url = url + '/v1';
    }
    const endpoint = url + '/chat/completions';

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: messages,
        max_tokens: 2048,
        temperature: 0.7,
        stream: false,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`API 请求失败 (${response.status}): ${text}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '';
  },

  // 取消当前请求
  cancel(controller) {
    if (controller) {
      controller.abort();
    }
  }
};