// jsdom lacks these Node globals; react-router uses them at import time
const { TextEncoder, TextDecoder } = require('node:util')

// jsdom lacks MessageChannel; antd Select and React scheduling use it for
// macro tasks. Node's worker_threads ports keep jest's event loop alive,
// so shim it with setTimeout instead.
class MessageChannel {
  constructor() {
    const port1 = { onmessage: null }
    this.port1 = port1
    this.port2 = {
      postMessage: (data) => {
        setTimeout(() => {
          if (port1.onmessage) {
            port1.onmessage({ data })
          }
        }, 0)
      },
    }
  }
}

Object.assign(globalThis, { TextEncoder, TextDecoder, MessageChannel })
