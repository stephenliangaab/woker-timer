/* ============================================
   牛马时钟 - 核心计算逻辑
   ============================================ */

// 全局变量
let updateInterval = null; // 定时器引用
let messageUpdateInterval = null; // 消息更新定时器

// DOM 元素引用
const salaryInput = document.getElementById('salary');
const startTimeInput = document.getElementById('startTime');
const endTimeInput = document.getElementById('endTime');
const saveBtn = document.getElementById('saveBtn');

const earnedAmountEl = document.getElementById('earnedAmount');
const remainingAmountEl = document.getElementById('remainingAmount');
const progressPercentEl = document.getElementById('progressPercent');
const progressFillEl = document.getElementById('progressFill');
const countdownEl = document.getElementById('countdown');
const workTimeEl = document.getElementById('workTime');
const messageTextEl = document.getElementById('messageText');

// ============================================
// 数据持久化功能
// ============================================

/**
 * 保存用户设置到 localStorage
 */
function saveSettings() {
    const settings = {
        salary: salaryInput.value,
        startTime: startTimeInput.value,
        endTime: endTimeInput.value
    };
    localStorage.setItem('niumaClockSettings', JSON.stringify(settings));
}

/**
 * 从 localStorage 加载用户设置
 */
function loadSettings() {
    const saved = localStorage.getItem('niumaClockSettings');
    if (saved) {
        try {
            const settings = JSON.parse(saved);
            if (settings.salary) salaryInput.value = settings.salary;
            if (settings.startTime) startTimeInput.value = settings.startTime;
            if (settings.endTime) endTimeInput.value = settings.endTime;
        } catch (e) {
            console.error('加载设置失败:', e);
        }
    }
}

// ============================================
// 核心计算函数
// ============================================

/**
 * 将时间字符串转换为分钟数（从00:00开始）
 * @param {string} timeStr - 时间字符串，格式：HH:MM
 * @returns {number} 分钟数
 */
function timeToMinutes(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
}

/**
 * 将分钟数转换为时间字符串
 * @param {number} minutes - 分钟数
 * @returns {string} 时间字符串，格式：HH:MM
 */
function minutesToTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * 格式化金额显示
 * @param {number} amount - 金额
 * @returns {string} 格式化后的金额字符串
 */
function formatAmount(amount) {
    return `¥${amount.toFixed(2)}`;
}

/**
 * 格式化时间显示（小时和分钟）
 * @param {number} minutes - 分钟数
 * @returns {string} 格式化后的时间字符串
 */
function formatWorkTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}小时 ${mins}分钟`;
}

/**
 * 格式化倒计时显示
 * @param {number} minutes - 剩余分钟数
 * @returns {string} 格式化后的倒计时字符串
 */
function formatCountdown(minutes) {
    if (minutes <= 0) {
        return '00:00:00';
    }
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const secs = minutes % 1 * 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(Math.floor(secs)).padStart(2, '0')}`;
}

/**
 * 计算今日工资信息
 */
function calculateSalary() {
    // 获取用户输入
    const salary = parseFloat(salaryInput.value) || 0;
    const startTime = startTimeInput.value || '09:00';
    const endTime = endTimeInput.value || '18:00';

    // 如果月薪为0，显示默认信息
    if (salary === 0) {
        earnedAmountEl.textContent = '¥0.00';
        remainingAmountEl.textContent = '¥0.00';
        progressPercentEl.textContent = '0%';
        progressFillEl.style.width = '0%';
        countdownEl.textContent = '--:--:--';
        workTimeEl.textContent = '0小时 0分钟';
        return;
    }

    // 计算日薪（按22个工作日）
    const dailySalary = salary / 22;

    // 计算工作时长（分钟）
    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);
    const workDurationMinutes = endMinutes - startMinutes;

    // 如果下班时间小于上班时间，说明跨天（如夜班）
    if (workDurationMinutes <= 0) {
        const nextDayMinutes = 24 * 60;
        const actualWorkDuration = nextDayMinutes - startMinutes + endMinutes;
        // 这里简化处理，假设不超过24小时
        workDurationMinutes = actualWorkDuration;
    }

    // 计算时薪
    const hourlySalary = dailySalary / (workDurationMinutes / 60);

    // 获取当前时间
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
    const currentTotalMinutes = now.getHours() * 60 + now.getMinutes();

    // 计算已工作分钟数
    let workedMinutes = 0;
    if (currentTotalMinutes >= startMinutes) {
        // 已经过了上班时间
        workedMinutes = currentTotalMinutes - startMinutes;
        
        // 如果还没到下班时间
        if (currentTotalMinutes < endMinutes) {
            // 正常计算
        } else {
            // 已经过了下班时间，显示全天工资
            workedMinutes = workDurationMinutes;
        }
    } else {
        // 还没到上班时间
        workedMinutes = 0;
    }

    // 计算已挣金额
    const earnedAmount = (hourlySalary * workedMinutes) / 60;

    // 计算剩余金额
    const remainingAmount = Math.max(0, dailySalary - earnedAmount);

    // 计算工作进度百分比
    const progressPercent = Math.min(100, (workedMinutes / workDurationMinutes) * 100);

    // 计算倒计时（距离下班的分钟数）
    let countdownMinutes = 0;
    if (currentTotalMinutes < endMinutes) {
        countdownMinutes = endMinutes - currentMinutes;
    } else {
        countdownMinutes = 0;
    }

    // 更新显示
    earnedAmountEl.textContent = formatAmount(earnedAmount);
    remainingAmountEl.textContent = formatAmount(remainingAmount);
    progressPercentEl.textContent = `${progressPercent.toFixed(1)}%`;
    progressFillEl.style.width = `${progressPercent}%`;
    
    // 更新倒计时（每秒更新）
    if (countdownMinutes > 0) {
        const remainingSeconds = Math.floor((endMinutes - currentMinutes) * 60);
        const hours = Math.floor(remainingSeconds / 3600);
        const mins = Math.floor((remainingSeconds % 3600) / 60);
        const secs = remainingSeconds % 60;
        countdownEl.textContent = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    } else {
        countdownEl.textContent = '00:00:00';
    }
    
    workTimeEl.textContent = formatWorkTime(workedMinutes);

    // 更新消息
    updateMessage(earnedAmount, dailySalary, progressPercent, countdownMinutes);
}

// ============================================
// 消息系统
// ============================================

/**
 * 牛马梗和骚话库
 */
const messages = {
    // 根据时间段的消息
    timeBased: {
        morning: [
            '新的一天开始了，牛马也要有梦想！',
            '早上好，打工人！今天也要努力摸鱼！',
            '一日之计在于晨，先摸个鱼再说~',
            '早起的牛马有草吃，晚起的牛马...也有草吃！',
            '又是元气满满（摸鱼）的一天！'
        ],
        noon: [
            '中午了，该休息一下了，摸鱼时间到！',
            '午休时间，让大脑和身体都放松一下~',
            '中午不摸鱼，下午没精神！',
            '午餐时间，补充能量，准备下午继续摸鱼！',
            '中午的太阳最毒，但摸鱼的心最甜！'
        ],
        afternoon: [
            '下午了，坚持就是胜利！',
            '下午茶时间，来杯咖啡继续摸鱼~',
            '下午的时光总是特别漫长，但摸鱼让时间飞逝！',
            '下午好，打工人！距离下班又近了一步！',
            '下午不努力，晚上徒伤悲（摸鱼）！'
        ],
        nearEnd: [
            '快下班了！坚持住，胜利就在前方！',
            '倒计时开始，准备收拾东西下班！',
            '最后冲刺，摸鱼也要有始有终！',
            '下班倒计时，心情开始起飞~',
            '马上就要解放了，再坚持一下！'
        ],
        afterWork: [
            '下班了！恭喜你，今天的摸鱼任务完成！',
            '下班快乐！今天又是充实（摸鱼）的一天！',
            '下班了，该享受生活了！',
            '恭喜你成功度过了一天，明天继续！',
            '下班时间到，牛马也要休息！'
        ]
    },
    // 根据金额的消息
    amountBased: [
        { threshold: 0.1, messages: ['刚开始，慢慢来~', '好的开始是成功的一半！'] },
        { threshold: 0.25, messages: ['已经挣了四分之一了，加油！', '进度不错，继续努力！'] },
        { threshold: 0.5, messages: ['一半了！胜利在望！', '进度过半，摸鱼也要有节奏！'] },
        { threshold: 0.75, messages: ['四分之三了，马上就到终点了！', '快完成了，再坚持一下！'] },
        { threshold: 0.9, messages: ['马上就要完成了！', '最后冲刺阶段！'] }
    ],
    // 随机牛马梗
    random: [
        '摸鱼一时爽，一直摸鱼一直爽！',
        '工作可以摸鱼，但摸鱼不能工作！',
        '今天也是努力摸鱼的一天！',
        '摸鱼不是偷懒，是战略性休息！',
        '牛马也有休息的权利！',
        '摸鱼让工作更有趣！',
        '适当的摸鱼可以提高工作效率！',
        '摸鱼是一门艺术，需要掌握好节奏！',
        '打工人，打工魂，摸鱼才是人上人！',
        '工作是为了生活，摸鱼是为了更好的生活！',
        '摸鱼不犯法，但犯困！',
        '摸鱼一时爽，一直摸鱼一直爽！',
        '今天也要元气满满地摸鱼！',
        '摸鱼是打工人最后的倔强！',
        '摸鱼让时间过得快一点！'
    ]
};

/**
 * 根据当前情况更新消息
 * @param {number} earnedAmount - 已挣金额
 * @param {number} dailySalary - 日薪
 * @param {number} progressPercent - 工作进度百分比
 * @param {number} countdownMinutes - 倒计时分钟数
 */
function updateMessage(earnedAmount, dailySalary, progressPercent, countdownMinutes) {
    const now = new Date();
    const hour = now.getHours();
    const progress = progressPercent / 100;

    let selectedMessages = [];

    // 根据时间段选择消息
    if (countdownMinutes <= 0) {
        // 已经下班
        selectedMessages = messages.timeBased.afterWork;
    } else if (countdownMinutes <= 60) {
        // 快下班了（1小时内）
        selectedMessages = messages.timeBased.nearEnd;
    } else if (hour >= 14) {
        // 下午
        selectedMessages = messages.timeBased.afternoon;
    } else if (hour >= 12) {
        // 中午
        selectedMessages = messages.timeBased.noon;
    } else {
        // 上午
        selectedMessages = messages.timeBased.morning;
    }

    // 根据进度添加金额相关的消息
    for (const item of messages.amountBased) {
        if (progress >= item.threshold && progress < item.threshold + 0.1) {
            selectedMessages = [...selectedMessages, ...item.messages];
            break;
        }
    }

    // 合并随机消息
    selectedMessages = [...selectedMessages, ...messages.random];

    // 随机选择一条消息
    const randomIndex = Math.floor(Math.random() * selectedMessages.length);
    const selectedMessage = selectedMessages[randomIndex];

    // 更新显示
    messageTextEl.textContent = selectedMessage;
}

/**
 * 定时更新消息（每30秒）
 */
function startMessageUpdate() {
    if (messageUpdateInterval) {
        clearInterval(messageUpdateInterval);
    }
    messageUpdateInterval = setInterval(() => {
        const salary = parseFloat(salaryInput.value) || 0;
        if (salary > 0) {
            const startTime = startTimeInput.value || '09:00';
            const endTime = endTimeInput.value || '18:00';
            const dailySalary = salary / 22;
            const startMinutes = timeToMinutes(startTime);
            const endMinutes = timeToMinutes(endTime);
            const workDurationMinutes = endMinutes - startMinutes;
            
            const now = new Date();
            const currentMinutes = now.getHours() * 60 + now.getMinutes();
            let workedMinutes = 0;
            if (currentMinutes >= startMinutes && currentMinutes < endMinutes) {
                workedMinutes = currentMinutes - startMinutes;
            } else if (currentMinutes >= endMinutes) {
                workedMinutes = workDurationMinutes;
            }
            
            const hourlySalary = dailySalary / (workDurationMinutes / 60);
            const earnedAmount = (hourlySalary * workedMinutes) / 60;
            const progressPercent = (workedMinutes / workDurationMinutes) * 100;
            const countdownMinutes = currentMinutes < endMinutes ? endMinutes - currentMinutes : 0;
            
            updateMessage(earnedAmount, dailySalary, progressPercent, countdownMinutes);
        }
    }, 60000); // 每60秒更新一次
}

// ============================================
// 实时更新功能
// ============================================

/**
 * 开始实时更新
 */
function startUpdate() {
    // 清除之前的定时器
    if (updateInterval) {
        clearInterval(updateInterval);
    }
    
    // 立即执行一次计算
    calculateSalary();
    
    // 每3秒更新一次
    updateInterval = setInterval(() => {
        calculateSalary();
    }, 3000);
    
    // 启动消息更新
    startMessageUpdate();
}

/**
 * 停止实时更新
 */
function stopUpdate() {
    if (updateInterval) {
        clearInterval(updateInterval);
        updateInterval = null;
    }
    if (messageUpdateInterval) {
        clearInterval(messageUpdateInterval);
        messageUpdateInterval = null;
    }
}

// ============================================
// 事件监听
// ============================================

// 保存按钮点击事件
saveBtn.addEventListener('click', () => {
    saveSettings();
    // 显示保存成功提示
    const originalText = saveBtn.textContent;
    saveBtn.textContent = '已保存！';
    saveBtn.style.background = 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
    setTimeout(() => {
        saveBtn.textContent = originalText;
        saveBtn.style.background = '';
    }, 2000);
    
    // 重新开始计算
    startUpdate();
});

// 输入框变化事件
salaryInput.addEventListener('input', () => {
    startUpdate();
});

startTimeInput.addEventListener('change', () => {
    startUpdate();
});

endTimeInput.addEventListener('change', () => {
    startUpdate();
});

// ============================================
// 页面加载时初始化
// ============================================

// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', () => {
    // 加载保存的设置
    loadSettings();
    
    // 开始实时更新
    startUpdate();
    
    // 页面可见性变化时，重新开始更新（防止标签页切换导致时间不准确）
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            startUpdate();
        }
    });
});

