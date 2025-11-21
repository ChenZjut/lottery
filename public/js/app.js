console.log('前端JS已加载');

let camera, scene, renderer;
let threeDCards = [];
let isDrawing = false;
let rotationTween = null;
let prizes = [];

// 确保在 DOM 加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM 加载完成，开始初始化');
    init();
});

async function init() {
    console.log('初始化开始');
    
    try {
        // 先加载奖品数据
        createLights()

        await loadPrizes();
        initScene();
        createPrizeCards();
        initControls();
        animate();
        console.log('初始化完成');
    } catch (error) {
        console.error('初始化失败:', error);
        alert('初始化失败: ' + error.message);
    }
}

async function loadPrizes() {
    console.log('开始加载奖品数据');
    
    try {
        const response = await fetch('/getPrizes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        
        if (data.success) {
            prizes = data.data;
            console.log(`成功加载 ${prizes.length} 个奖品`);
        } else {
            throw new Error('获取奖品数据失败');
        }
    } catch (error) {
        console.error('加载奖品失败:', error);
        // 使用默认奖品数据
        prizes = [
            { id: 1, name: 'iPhone 15', count: 2, remaining: 2, image: '🎁' },
            { id: 2, name: 'MacBook Pro', count: 1, remaining: 1, image: '💻' },
            { id: 3, name: 'iPad Air', count: 3, remaining: 3, image: '📱' },
            { id: 4, name: 'AirPods Pro', count: 5, remaining: 5, image: '🎧' },
            { id: 5, name: 'Apple Watch', count: 4, remaining: 4, image: '⌚' }
        ];
        console.log('使用默认奖品数据');
    }
}

function initScene() {
    console.log('初始化场景');
    
    // 创建相机
    camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 1, 10000);
    camera.position.z = 3000;

    // 创建场景
    scene = new THREE.Scene();

    // 创建渲染器
    renderer = new THREE.CSS3DRenderer();
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.getElementById('container').appendChild(renderer.domElement);
    
    console.log('场景初始化完成');
}

function createPrizeCards() {
    console.log('创建奖品卡片');
    
    if (!scene) {
        throw new Error('场景未初始化');
    }
    
    // 清空现有卡片
    threeDCards.forEach(card => {
        try {
            scene.remove(card);
        } catch (e) {
            console.warn('移除卡片失败:', e);
        }
    });
    threeDCards = [];

    // 创建球体布局
    const vector = new THREE.Vector3();
    
    // 生成足够多的卡片形成完整球体
    const totalCards = Math.max(100, prizes.length * 10);
    
    for (let i = 0; i < totalCards; i++) {
        // 循环使用奖品数据
        const prizeIndex = i % prizes.length;
        const prize = prizes[prizeIndex];
        
        const element = createCardElement(prize, i);
        const object = new THREE.CSS3DObject(element);
        
        // 使用球体坐标分布
        const phi = Math.acos(-1 + (2 * i) / totalCards);
        const theta = Math.sqrt(totalCards * Math.PI) * phi;
        
        object.position.setFromSphericalCoords(800, phi, theta);
        vector.copy(object.position).multiplyScalar(2);
        object.lookAt(vector);
        
        scene.add(object);
        threeDCards.push(object);
    }
    
    console.log(`创建了 ${threeDCards.length} 个卡片`);
}

function createCardElement(prize, id) {
    const element = document.createElement('div');
    element.className = 'prize-card';
    element.id = 'card-' + id;
    
    // 创建图片容器
    const imageContainer = document.createElement('div');
    imageContainer.className = 'prize-image';
    
    // 判断是图片路径还是表情符号
    if (prize.image && (prize.image.includes('.jpg') || prize.image.includes('.png') || prize.image.includes('.jpeg') || prize.image.includes('.gif'))) {
        // 如果是图片路径，创建img元素
        const img = document.createElement('img');
        img.src = prize.image;
        img.alt = prize.name;
        img.style.cssText = `
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
        `;
        
        // 图片加载失败时显示默认图标
        img.onerror = function() {
            imageContainer.innerHTML = '';
            const fallbackIcon = document.createElement('div');
            fallbackIcon.textContent = '🎁';
            imageContainer.appendChild(fallbackIcon);
        };
        
        imageContainer.appendChild(img);
    } else {
        // 如果是表情符号或没有图片，显示默认图标
        const icon = document.createElement('div');
        icon.textContent = prize.image || '🎁';
        imageContainer.appendChild(icon);
    }
    
    const nameDiv = document.createElement('div');
    nameDiv.className = 'prize-name';
    nameDiv.textContent = prize.name;
    
    // 添加数量信息
    const countDiv = document.createElement('div');
    countDiv.className = 'prize-count';
    countDiv.textContent = `剩余: ${prize.remaining}/${prize.count}`;
    
    element.appendChild(imageContainer);
    element.appendChild(nameDiv);
    element.appendChild(countDiv);
    
    return element;
}

function initControls() {
    console.log('初始化控件');
    
    document.getElementById('drawBtn').addEventListener('click', startDraw);
    document.getElementById('resetBtn').addEventListener('click', showResetConfirm);
    document.getElementById('exportBtn').addEventListener('click', showExportConfirm);
    document.getElementById('closeResult').addEventListener('click', closeResult);
    document.getElementById('musicBtn').addEventListener('click', toggleMusic);
}

// 显示重置确认对话框
function showResetConfirm() {
    // 创建自定义确认对话框
    const confirmDialog = document.createElement('div');
    confirmDialog.id = 'resetConfirmDialog';
    confirmDialog.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 2000;
        backdrop-filter: blur(5px);
    `;
    
    confirmDialog.innerHTML = `
        <div style="
            background: linear-gradient(145deg, #667eea, #764ba2);
            padding: 40px;
            border-radius: 20px;
            text-align: center;
            color: white;
            max-width: 400px;
            width: 90%;
            border: 3px solid gold;
            box-shadow: 0 15px 35px rgba(0, 0, 0, 0.3);
        ">
            <h2 style="color: gold; margin-bottom: 20px; font-size: 28px;">⚠️ 确认重置</h2>
            <p style="font-size: 18px; margin-bottom: 30px; line-height: 1.5;">
                确定要重置所有数据吗？<br>
                <span style="color: #ff6b6b; font-weight: bold;">此操作将清空所有中奖记录！</span>
            </p>
            <div style="display: flex; gap: 20px; justify-content: center;">
                <button id="confirmReset" style="
                    padding: 12px 30px;
                    background: linear-gradient(145deg, #ff6b6b, #ff8e53);
                    color: white;
                    border: none;
                    border-radius: 25px;
                    cursor: pointer;
                    font-size: 16px;
                    font-weight: bold;
                ">确认重置</button>
                <button id="cancelReset" style="
                    padding: 12px 30px;
                    background: linear-gradient(145deg, #6c757d, #495057);
                    color: white;
                    border: none;
                    border-radius: 25px;
                    cursor: pointer;
                    font-size: 16px;
                    font-weight: bold;
                ">取消</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(confirmDialog);
    
    // 绑定确认按钮事件
    document.getElementById('confirmReset').addEventListener('click', () => {
        document.body.removeChild(confirmDialog);
        resetData();
    });
    
    // 绑定取消按钮事件
    document.getElementById('cancelReset').addEventListener('click', () => {
        document.body.removeChild(confirmDialog);
    });
    
    // 点击背景也可以取消
    confirmDialog.addEventListener('click', (e) => {
        if (e.target === confirmDialog) {
            document.body.removeChild(confirmDialog);
        }
    });
}

// 显示导出确认对话框
function showExportConfirm() {
    // 创建自定义确认对话框
    const confirmDialog = document.createElement('div');
    confirmDialog.id = 'exportConfirmDialog';
    confirmDialog.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 2000;
        backdrop-filter: blur(5px);
    `;
    
    confirmDialog.innerHTML = `
        <div style="
            background: linear-gradient(145deg, #667eea, #764ba2);
            padding: 40px;
            border-radius: 20px;
            text-align: center;
            color: white;
            max-width: 400px;
            width: 90%;
            border: 3px solid gold;
            box-shadow: 0 15px 35px rgba(0, 0, 0, 0.3);
        ">
            <h2 style="color: gold; margin-bottom: 20px; font-size: 28px;">📊 导出记录</h2>
            <p style="font-size: 18px; margin-bottom: 30px; line-height: 1.5;">
                确定要导出中奖记录吗？<br>
                <span style="color: #6bcf7f; font-weight: bold;">将下载Excel格式的中奖记录文件</span>
            </p>
            <div style="display: flex; gap: 20px; justify-content: center;">
                <button id="confirmExport" style="
                    padding: 12px 30px;
                    background: linear-gradient(145deg, #6bcf7f, #4d96ff);
                    color: white;
                    border: none;
                    border-radius: 25px;
                    cursor: pointer;
                    font-size: 16px;
                    font-weight: bold;
                ">确认导出</button>
                <button id="cancelExport" style="
                    padding: 12px 30px;
                    background: linear-gradient(145deg, #6c757d, #495057);
                    color: white;
                    border: none;
                    border-radius: 25px;
                    cursor: pointer;
                    font-size: 16px;
                    font-weight: bold;
                ">取消</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(confirmDialog);
    
    // 绑定确认按钮事件
    document.getElementById('confirmExport').addEventListener('click', () => {
        document.body.removeChild(confirmDialog);
        exportRecords();
    });
    
    // 绑定取消按钮事件
    document.getElementById('cancelExport').addEventListener('click', () => {
        document.body.removeChild(confirmDialog);
    });
    
    // 点击背景也可以取消
    confirmDialog.addEventListener('click', (e) => {
        if (e.target === confirmDialog) {
            document.body.removeChild(confirmDialog);
        }
    });
}

async function startDraw() {
    if (isDrawing) {
        console.log('抽奖已在进行中');
        return;
    }
    
    console.log('开始抽奖');
    isDrawing = true;
    document.getElementById('drawBtn').disabled = true;
    document.getElementById('drawBtn').textContent = '抽奖中...';
    
    try {
        // 开始快速旋转效果
        await startFastRotation();
        
        // 发送抽奖请求
        const response = await fetch('/draw', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        
        if (data.success) {
            // 抽奖成功，更新奖品显示
            await stopRotationAndShowResult(data.prize);
        } else {
            alert(data.message);
            stopRotationImmediately();
        }
    } catch (error) {
        console.error('抽奖失败:', error);
        alert('抽奖失败，请检查网络连接');
        stopRotationImmediately();
    } finally {
        isDrawing = false;
        document.getElementById('drawBtn').disabled = false;
        document.getElementById('drawBtn').textContent = '开始抽奖';
    }
}
// 开始快速旋转效果
function startFastRotation() {
    return new Promise((resolve) => {
        // 停止任何现有的旋转动画
        if (rotationTween) {
            rotationTween.stop();
        }
        
        // 重置旋转角度
        scene.rotation.y = 0;
        
        // 创建快速旋转动画 - 参考您提供的 rotateBall 函数
        rotationTween = new TWEEN.Tween(scene.rotation)
            .to({ y: Math.PI * 2 }, 3000) // 旋转6圈，持续3秒
            .onUpdate(render)
            .start()
            .onComplete(() => {
                resolve();
            });
    });
}

// 停止旋转并显示结果
function stopRotationAndShowResult(prize) {
    return new Promise((resolve) => {
        // 停止快速旋转
        if (rotationTween) {
            rotationTween.stop();
        }
        
        // 重新加载奖品数据以确保数据同步
        reloadPrizesAndUpdateDisplay(prize);
        
        // 显示结果
        showResult(prize);
        resolve();
    });
}

// 重新加载奖品数据并更新显示
async function reloadPrizesAndUpdateDisplay(currentPrize) {
    try {
        const response = await fetch('/getPrizes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        
        if (data.success) {
            // 更新本地奖品数据
            prizes = data.data;
            
            // 更新所有卡片的显示
            updateAllCardsDisplay();
            
            console.log('奖品数据已更新');
        }
    } catch (error) {
        console.error('重新加载奖品数据失败:', error);
        // 如果重新加载失败，手动更新当前奖品数量
        manualUpdatePrizeRemaining(currentPrize.id);
    }
}

// 手动更新奖品剩余数量（备用方案）
function manualUpdatePrizeRemaining(prizeId) {
    const prize = prizes.find(p => p.id === prizeId);
    if (prize && prize.remaining > 0) {
        prize.remaining -= 1;
        updateAllCardsDisplay();
        console.log(`手动更新奖品 ${prizeId} 剩余数量: ${prize.remaining}`);
    }
}

// 更新所有卡片的显示
function updateAllCardsDisplay() {
    threeDCards.forEach((card, index) => {
        const cardElement = card.element;
        const nameElement = cardElement.querySelector('div:nth-child(2)'); // 奖品名称元素
        const countElement = cardElement.querySelector('div:nth-child(3)'); // 数量元素
        
        if (nameElement && countElement) {
            const cardPrizeName = nameElement.textContent;
            const prize = prizes.find(p => p.name === cardPrizeName);
            
            if (prize) {
                countElement.textContent = `剩余: ${prize.remaining}/${prize.count}`;
                
                // 根据剩余数量更新样式
                if (prize.remaining === 0) {
                    cardElement.style.opacity = '0.5';
                    cardElement.style.filter = 'grayscale(0.8)';
                    cardElement.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                } else {
                    cardElement.style.opacity = '1';
                    cardElement.style.filter = 'none';
                    cardElement.style.borderColor = 'rgba(255, 255, 255, 0.4)';
                }
            }
        }
    });
}

// 立即停止旋转（用于错误情况）
function stopRotationImmediately() {
    if (rotationTween) {
        rotationTween.stop();
    }
}

function showResult(prize) {
    document.getElementById('prizeName').textContent = prize.name;
    const prizeImageElement = document.getElementById('prizeImage');
    
    // 清空之前的内容
    prizeImageElement.innerHTML = '';
    
    // 判断是图片路径还是纯文本
    if (prize.image && (prize.image.includes('.jpg') || prize.image.includes('.png') || prize.image.includes('.jpeg') || prize.image.includes('.gif'))) {
        // 如果是图片路径，创建img元素
        const img = document.createElement('img');
        img.src = prize.image;
        img.alt = prize.name;
        img.style.cssText = `
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
            border-radius: 10px;
        `;
        
        // 图片加载失败时显示默认图标
        img.onerror = function() {
            prizeImageElement.innerHTML = '';
            const fallbackIcon = document.createElement('div');
            fallbackIcon.textContent = '🎉';
            fallbackIcon.style.cssText = 'font-size: 48px;';
            prizeImageElement.appendChild(fallbackIcon);
        };
        
        prizeImageElement.appendChild(img);
    } else {
        // 如果是纯文本或表情符号
        const icon = document.createElement('div');
        icon.textContent = prize.image || '🎉';
        icon.style.cssText = 'font-size: 48px;';
        prizeImageElement.appendChild(icon);
    }
    
    // 显示结果面板
    const resultPanel = document.getElementById('resultPanel');
    resultPanel.classList.remove('hidden');
    
    // 播放中奖音效
    playWinSound();
}

// 播放中奖音效函数
function playWinSound() {
    new Audio('/music/win.mp3').play().catch(e => console.log('播放音效失败'));
}

function closeResult() {
    document.getElementById('resultPanel').classList.add('hidden');
}

// 原有的重置函数保持不变
async function resetData() {
    try {
        const response = await fetch('/reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        if (data.success) {
            // 显示成功提示
            showResetSuccess();
        }
    } catch (error) {
        console.error('重置失败:', error);
        alert('重置失败，请重试');
    }
}

// 显示重置成功提示
function showResetSuccess() {
    const successMsg = document.createElement('div');
    successMsg.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(145deg, #6bcf7f, #4d96ff);
        color: white;
        padding: 20px 40px;
        border-radius: 15px;
        font-size: 18px;
        font-weight: bold;
        z-index: 2000;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
        border: 2px solid gold;
    `;
    successMsg.textContent = '✅ 数据重置成功！';
    
    document.body.appendChild(successMsg);
    
    // 2秒后自动消失
    setTimeout(() => {
        if (document.body.contains(successMsg)) {
            document.body.removeChild(successMsg);
        }
        location.reload();
    }, 2000);
}

// 导出函数
async function exportRecords() {
    try {
        const response = await fetch('/export', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        if (data.success) {
            showExportSuccess();
        } else {
            alert('导出失败：' + (data.message || '未知错误'));
        }
    } catch (error) {
        console.error('导出失败:', error);
        alert('导出失败，请检查网络连接');
    }
}

// 显示导出成功提示
function showExportSuccess() {
    const successMsg = document.createElement('div');
    successMsg.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(145deg, #6bcf7f, #4d96ff);
        color: white;
        padding: 20px 40px;
        border-radius: 15px;
        font-size: 18px;
        font-weight: bold;
        z-index: 2000;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
        border: 2px solid gold;
    `;
    successMsg.textContent = '✅ 导出成功！文件已下载';
    
    document.body.appendChild(successMsg);
    
    // 2秒后自动消失
    setTimeout(() => {
        if (document.body.contains(successMsg)) {
            document.body.removeChild(successMsg);
        }
    }, 2000);
}

function toggleMusic() {
    const music = document.getElementById('bgMusic');
    if (music.paused) {
        music.play().catch(e => console.log('播放音乐失败:', e));
    } else {
        music.pause();
    }
}

function animate() {
    requestAnimationFrame(animate);
    TWEEN.update();
    
    // 缓慢自动旋转
    scene.rotation.y += 0.002;
    
    render();
}

function render() {
    if (renderer && scene && camera) {
        renderer.render(scene, camera);
    }
}

// 窗口大小调整
window.addEventListener('resize', function() {
    if (camera && renderer) {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        render();
    }
});

function createLights() {
    const lightsContainer = document.getElementById('lightsContainer');
    const lightCount = 50;
    
    for (let i = 0; i < lightCount; i++) {
        const light = document.createElement('div');
        light.className = 'light';
        
        // 随机位置
        const left = Math.random() * 100;
        const top = Math.random() * 100;
        
        // 随机大小和动画延迟
        const size = 2 + Math.random() * 4;
        const delay = Math.random() * 5;
        
        light.style.cssText = `
            left: ${left}%;
            top: ${top}%;
            width: ${size}px;
            height: ${size}px;
            animation-delay: ${delay}s;
        `;
        
        lightsContainer.appendChild(light);
    }
}