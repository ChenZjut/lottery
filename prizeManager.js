const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

class PrizeManager {
  constructor() {
    this.prizes = [];
    this.records = [];
    this.dataPath = path.join(__dirname, 'data');
    this.prizeFile = path.join(this.dataPath, 'prizes.xlsx');
    this.recordFile = path.join(this.dataPath, 'records.json');
  }

  init() {
    // 确保数据目录存在
    if (!fs.existsSync(this.dataPath)) {
      fs.mkdirSync(this.dataPath, { recursive: true });
    }
    
    // 加载奖品数据
    this.loadPrizes();
    
    // 加载中奖记录
    this.loadRecords();
  }

  loadPrizes() {
    try {
      if (fs.existsSync(this.prizeFile)) {
        const workbook = XLSX.readFile(this.prizeFile);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const prizeData = XLSX.utils.sheet_to_json(worksheet);
        
        // 初始化奖品数据
        this.prizes = prizeData.map(prize => ({
          id: prize.id || Math.random().toString(36).substr(2, 9),
          name: prize.name || '未知奖品',
          count: parseInt(prize.count) || 1,
          remaining: parseInt(prize.remaining) || parseInt(prize.count) || 1,
          image: prize.image || 'default.jpg'
        }));
        
        console.log(`加载了 ${this.prizes.length} 个奖品`);
      } else {
        // 创建示例奖品文件
        this.createSamplePrizeFile();
      }
    } catch (error) {
      console.error('加载奖品数据失败:', error);
      this.createSamplePrizeFile();
    }
  }

  createSamplePrizeFile() {
    const samplePrizes = [
      { id: 1, name: 'iPhone 15', count: 2, remaining: 2, image: '/img/iphone.jpg' },
      { id: 2, name: 'MacBook Pro', count: 1, remaining: 1, image: '/img/macbook.jpg' },
      { id: 3, name: 'iPad Air', count: 3, remaining: 3, image: '/img/ipad.jpg' },
      { id: 4, name: 'AirPods Pro', count: 5, remaining: 5, image: '/img/airpods.jpg' },
      { id: 5, name: 'Apple Watch', count: 4, remaining: 4, image: '/img/watch.jpg' }
    ];
  
    const worksheet = XLSX.utils.json_to_sheet(samplePrizes);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Prizes');
    XLSX.writeFile(workbook, this.prizeFile);
    
    this.prizes = samplePrizes;
    console.log('已创建示例奖品文件');
  }

  loadRecords() {
    try {
      if (fs.existsSync(this.recordFile)) {
        const data = fs.readFileSync(this.recordFile, 'utf8');
        
        // 检查文件是否为空
        if (data.trim() === '') {
          console.log('记录文件为空，初始化为空数组');
          this.records = [];
          this.saveRecords(); // 保存空数组
          return;
        }
        
        this.records = JSON.parse(data);
        console.log(`加载了 ${this.records.length} 条中奖记录`);
      } else {
        // 文件不存在，创建空记录文件
        console.log('记录文件不存在，创建空文件');
        this.records = [];
        this.saveRecords();
      }
    } catch (error) {
      console.error('加载中奖记录失败:', error);
      console.log('重置记录文件');
      this.records = [];
      this.saveRecords();
    }
  }

  saveRecords() {
    try {
      // 确保目录存在
      if (!fs.existsSync(this.dataPath)) {
        fs.mkdirSync(this.dataPath, { recursive: true });
      }
      
      // 写入JSON数据
      fs.writeFileSync(this.recordFile, JSON.stringify(this.records, null, 2));
      console.log(`已保存 ${this.records.length} 条记录到 ${this.recordFile}`);
    } catch (error) {
      console.error('保存中奖记录失败:', error);
    }
  }

  getPrizes() {
    return this.prizes.map(prize => ({
      id: prize.id,
      name: prize.name,
      count: prize.count,
      remaining: prize.remaining,
      image: prize.image
    }));
  }

  drawPrize() {
    // 过滤还有剩余的奖品
    const availablePrizes = this.prizes.filter(prize => prize.remaining > 0);
    
    if (availablePrizes.length === 0) {
      return { success: false, message: "所有奖品已抽完" };
    }

    // 根据剩余数量计算权重（剩余越多，权重越高）
    const weightedPrizes = [];
    availablePrizes.forEach(prize => {
      const weight = prize.remaining;
      for (let i = 0; i < weight; i++) {
        weightedPrizes.push(prize);
      }
    });

    // 随机选择一个奖品
    const randomIndex = Math.floor(Math.random() * weightedPrizes.length);
    const selectedPrize = weightedPrizes[randomIndex];
    
    // 更新剩余数量
    selectedPrize.remaining--;
    
    // 记录中奖信息
    const record = {
      id: this.records.length + 1,
      prizeId: selectedPrize.id,
      prizeName: selectedPrize.name,
      time: new Date().toLocaleString('zh-CN')
    };
    
    this.records.push(record);
    this.saveRecords();
    
    console.log(`抽中奖品: ${selectedPrize.name}, 剩余: ${selectedPrize.remaining}`);
    
    return {
      success: true,
      prize: {
        id: selectedPrize.id,
        name: selectedPrize.name,
        image: selectedPrize.image
      },
      record: record
    };
  }

  reset() {
    // 重置奖品剩余数量
    this.prizes.forEach(prize => {
      prize.remaining = prize.count;
    });
    
    // 清空中奖记录
    this.records = [];
    this.saveRecords();
    
    console.log('已重置所有数据');
  }

  getRecords() {
    return this.records;
  }

  exportRecords() {
    try {
      const data = [['序号', '奖品ID', '奖品名称', '中奖时间']];
      
      this.records.forEach(record => {
        data.push([
          record.id,
          record.prizeId,
          record.prizeName,
          record.time
        ]);
      });

      const worksheet = XLSX.utils.aoa_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, '中奖记录');
      
      const exportPath = path.join(this.dataPath, '中奖记录.xlsx');
      XLSX.writeFile(workbook, exportPath);
      
      console.log(`已导出 ${this.records.length} 条记录到 ${exportPath}`);
      
      return exportPath;
    } catch (error) {
      console.error('导出记录失败:', error);
      throw error;
    }
  }
}

module.exports = new PrizeManager();