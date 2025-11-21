const express = require("express");
const opn = require("opn");
const bodyParser = require("body-parser");
const path = require("path");
const fs = require("fs");
const PrizeManager = require("./prizeManager");

let app = express(),
  port = 8090;

app.use(bodyParser.json({ limit: "1mb" }));
app.use(bodyParser.urlencoded({ extended: true }));

if (process.argv.length > 2) {
  port = process.argv[2];
}

app.use(express.static(path.join(__dirname, 'public')));

app.use('/img', express.static(path.join(__dirname, 'public', 'img')));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 设置跨域访问 - 修复这里的问题
app.use(function(req, res, next) {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "X-Requested-With");
  res.header("Access-Control-Allow-Methods", "PUT,POST,GET,DELETE,OPTIONS");
  res.header("X-Powered-By", " 3.2.1");
  res.header("Content-Type", "application/json;charset=utf-8");
  next();
});

// 获取奖品列表
app.post("/getPrizes", (req, res) => {
  const prizes = PrizeManager.getPrizes();
  res.json({ success: true, data: prizes });
});

// 抽奖接口
app.post("/draw", (req, res) => {
  try {
    const result = PrizeManager.drawPrize();
    if (result.success) {
      res.json({ 
        success: true, 
        prize: result.prize,
        record: result.record
      });
    } else {
      res.json({ success: false, message: result.message });
    }
  } catch (error) {
    res.json({ success: false, message: "抽奖失败" });
  }
});

// 重置抽奖数据
app.post("/reset", (req, res) => {
  PrizeManager.reset();
  res.json({ success: true, message: "重置成功" });
});

// 获取中奖记录
app.post("/getRecords", (req, res) => {
  const records = PrizeManager.getRecords();
  res.json({ success: true, data: records });
});

// 导出中奖记录
app.post("/export", (req, res) => {
    try {
      const filePath = PrizeManager.exportRecords();
      // 返回相对路径，确保前端可以正确访问
      res.json({ success: true, url: "/data/中奖记录.xlsx" });
    } catch (error) {
      console.error('导出失败:', error);
      res.json({ success: false, message: "导出失败: " + error.message });
    }
  });

// 提供静态文件访问 - 添加这一行
app.use('/data', express.static(path.join(__dirname, 'data')));

// 初始化奖品管理器
PrizeManager.init();

// 服务器启动时自动重置数据
const shouldResetOnStart = true; // 设置为 true 则每次启动都重置
if (shouldResetOnStart) {
    console.log('服务器启动，重置抽奖数据...');
    PrizeManager.reset();
}

module.exports = {
  run: function(devPort, noOpen) {
    let openBrowser = true;
    if (process.argv.length > 3) {
      if (process.argv[3] && (process.argv[3] + "").toLowerCase() === "n") {
        openBrowser = false;
      }
    }

    if (noOpen) {
      openBrowser = noOpen !== "n";
    }

    if (devPort) {
      port = devPort;
    }

    let server = app.listen(port, '0.0.0.0', () => {
      let host = server.address().address;
      let port = server.address().port;
      
      // 修复地址显示
      let displayHost = host;
      if (host === '::' || host === '0.0.0.0' || host === '') {
        displayHost = '127.0.0.1';
      }
      
      console.log(`=================================`);
      console.log(`🎉 抽奖服务器启动成功！`);
      console.log(`📍 本地访问: http://${displayHost}:${port}`);
      console.log(`📍 本地访问: http://localhost:${port}`);
      console.log(`=================================`);
      
      if (openBrowser) {
        try {
          opn(`http://${displayHost}:${port}`);
        } catch (error) {
          console.log('自动打开浏览器失败，请手动访问上述地址');
        }
      }
    });

    // 添加错误处理
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`端口 ${port} 被占用，请使用其他端口`);
        process.exit(1);
      } else {
        console.error('服务器启动错误:', err);
        process.exit(1);
      }
    });
  }
};

module.exports.run();