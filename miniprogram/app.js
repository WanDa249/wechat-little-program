const { getEnvVersion, resolveApiBase } = require("./utils/request")

App({
    globalData: {
        envVersion: getEnvVersion(),
        apiBase: resolveApiBase()
    }
})
