// 抽奖系统核心类
class LotterySystem {
    constructor() {
        // 参与者列表
        this.participants = [];
        // 剩余参与者（未中奖）- 一旦中奖就会从此列表移除，确保不重复中奖
        this.remainingParticipants = [];
        // 奖项配置
        this.prizes = [];
        // 当前奖项索引
        this.currentPrizeIndex = 0;
        // 所有中奖记录
        this.allWinners = {};
        // 滚动状态
        this.isRolling = false;
        // 滚动定时器
        this.rollingTimer = null;
        // 当前轮次的中奖者
        this.currentWinners = [];
        // 所有已中奖者的ID集合（用于验证不重复中奖）
        this.allWinnersIds = new Set();
    }

    // 导入参与者
    importParticipants() {
        const input = document.getElementById('participantsInput').value.trim();
        if (!input) {
            alert('请输入参与者信息！');
            return;
        }

        const lines = input.split('\n');
        this.participants = [];

        lines.forEach((line, index) => {
            const parts = line.split(',').map(p => p.trim());
            if (parts.length >= 1 && parts[0]) {
                this.participants.push({
                    id: index + 1,
                    name: parts[0],
                    department: parts[1] || '未分配部门',
                    employeeId: parts[2] || `EMP${String(index + 1).padStart(3, '0')}`
                });
            }
        });

        this.remainingParticipants = [...this.participants];
        document.getElementById('participantCount').textContent = this.participants.length;

        if (this.participants.length > 0) {
            alert(`成功导入 ${this.participants.length} 名参与者！`);
        } else {
            alert('未能导入任何参与者，请检查格式！');
        }
    }

    // 加载示例数据
    loadSampleData() {
        const sampleData = `张三,技术部,001
李四,市场部,002
王五,人事部,003
赵六,财务部,004
孙七,运营部,005
周八,设计部,006
吴九,产品部,007
郑十,销售部,008
钱一,客服部,009
刘二,行政部,010
陈三,技术部,011
杨四,市场部,012
黄五,研发部,013
朱六,测试部,014
林七,运维部,015
何八,安全部,016
罗九,商务部,017
高十,法务部,018
徐一,品牌部,019
马二,公关部,020
梁三,策划部,021
韩四,编辑部,022
唐五,新媒体部,023
冯六,数据部,024
曹七,增长部,025
袁八,用户部,026
邓九,内容部,027
许十,视觉部,028
傅一,交互部,029
沈二,前端部,030`;

        document.getElementById('participantsInput').value = sampleData;
        this.importParticipants();
    }

    // 保存奖项配置
    savePrizeConfig() {
        this.prizes = [];
        let totalPrizeCount = 0;

        for (let i = 1; i <= 4; i++) {
            const name = document.getElementById(`prize${i}Name`).value;
            const count = parseInt(document.getElementById(`prize${i}Count`).value);
            const gift = document.getElementById(`prize${i}Gift`).value;

            if (name && count > 0 && gift) {
                this.prizes.push({
                    id: i,
                    name: name,
                    count: count,
                    gift: gift,
                    winners: []
                });
                totalPrizeCount += count;
            }
        }

        if (this.prizes.length > 0) {
            // 验证奖品总数不超过参与人数
            if (this.participants.length > 0 && totalPrizeCount > this.participants.length) {
                alert(`警告：奖品总数(${totalPrizeCount})超过参与人数(${this.participants.length})！\n请调整奖项配置。`);
                return;
            }
            alert(`已配置 ${this.prizes.length} 个奖项！总计 ${totalPrizeCount} 个奖品名额\n注意：每人在整个抽奖环节中只能中奖一次`);
        } else {
            alert('请至少配置一个奖项！');
        }
    }

    // 开始抽奖模式
    startLotteryMode() {
        if (this.participants.length === 0) {
            alert('请先导入参与者！');
            return;
        }

        if (this.prizes.length === 0) {
            this.savePrizeConfig();
            if (this.prizes.length === 0) {
                return;
            }
        }

        // 验证奖品总数不超过参与人数
        const totalPrizeCount = this.prizes.reduce((sum, prize) => sum + prize.count, 0);
        if (totalPrizeCount > this.participants.length) {
            alert(`无法开始抽奖！\n奖品总数(${totalPrizeCount})超过参与人数(${this.participants.length})\n请返回修改奖项配置。`);
            return;
        }

        // 重置状态 - 确保每次重新开始抽奖时，所有人都可以参与
        this.currentPrizeIndex = 0;
        this.allWinners = {};
        this.allWinnersIds.clear(); // 清空已中奖者ID集合
        this.remainingParticipants = [...this.participants]; // 重置剩余参与者列表

        // 切换界面
        document.getElementById('adminPanel').classList.add('hidden');
        document.getElementById('lotteryPanel').classList.remove('hidden');

        // 显示当前奖项
        this.displayCurrentPrize();
    }

    // 显示当前奖项信息
    displayCurrentPrize() {
        if (this.currentPrizeIndex >= this.prizes.length) {
            alert('所有奖项已抽取完毕！');
            this.showAllResults();
            return;
        }

        const prize = this.prizes[this.currentPrizeIndex];
        document.getElementById('currentPrizeName').textContent = prize.name;
        document.getElementById('currentPrizeGift').textContent = prize.gift;
        document.getElementById('currentPrizeCount').textContent = prize.count;

        // 更新剩余人数显示
        this.updateRemainingCount();

        // 清空中奖显示
        document.getElementById('winnersDisplay').innerHTML = '';
        this.currentWinners = [];

        // 重置按钮状态
        document.getElementById('startBtn').classList.remove('hidden');
        document.getElementById('stopBtn').classList.add('hidden');
        document.getElementById('nextBtn').classList.add('hidden');
    }

    // 更新剩余人数显示
    updateRemainingCount() {
        const remainingCountElement = document.getElementById('remainingCount');
        if (remainingCountElement) {
            remainingCountElement.textContent = this.remainingParticipants.length;
        }
    }

    // 开始滚动
    startRolling() {
        if (this.remainingParticipants.length === 0) {
            alert('没有剩余参与者了！所有人都已中奖。');
            return;
        }

        // 检查剩余人数是否足够
        const currentPrize = this.prizes[this.currentPrizeIndex];
        const remainingNeeded = currentPrize.count - this.currentWinners.length;
        if (this.remainingParticipants.length < remainingNeeded) {
            alert(`警告：剩余参与者(${this.remainingParticipants.length}人)不足以完成本轮抽奖(还需${remainingNeeded}人)！`);
        }

        if (this.isRolling) return;

        this.isRolling = true;
        document.getElementById('startBtn').classList.add('hidden');
        document.getElementById('stopBtn').classList.remove('hidden');

        // 播放滚动音效（如果有）
        const sound = document.getElementById('rollingSound');
        sound.play().catch(e => console.log('音效播放失败'));

        // 开始滚动显示
        this.rollingTimer = setInterval(() => {
            this.displayRandomName();
        }, 50);
    }

    // 显示随机名字
    displayRandomName() {
        if (this.remainingParticipants.length === 0) return;

        const randomIndex = Math.floor(Math.random() * this.remainingParticipants.length);
        const participant = this.remainingParticipants[randomIndex];

        const rollingNames = document.getElementById('rollingNames');
        rollingNames.innerHTML = `
            <div style="animation: rollIn 0.1s ease;">
                ${participant.name}
                <div style="font-size: 0.4em; color: #999; margin-top: 10px;">
                    ${participant.department}
                </div>
            </div>
        `;
    }

    // 停止滚动
    stopRolling() {
        if (!this.isRolling) return;

        this.isRolling = false;
        clearInterval(this.rollingTimer);

        // 停止音效
        const sound = document.getElementById('rollingSound');
        sound.pause();
        sound.currentTime = 0;

        // 选择中奖者
        this.selectWinner();

        // 播放中奖音效
        const winSound = document.getElementById('winSound');
        winSound.play().catch(e => console.log('音效播放失败'));
    }

    // 选择中奖者
    selectWinner() {
        if (this.remainingParticipants.length === 0) {
            alert('没有剩余参与者了！所有人都已中奖。');
            return;
        }

        // 随机选择一个中奖者（从未中奖的参与者中选择）
        const randomIndex = Math.floor(Math.random() * this.remainingParticipants.length);
        const winner = this.remainingParticipants[randomIndex];

        // 双重验证：确保该参与者之前没有中过奖
        if (this.allWinnersIds.has(winner.id)) {
            console.error('系统错误：选中的人已经中过奖！', winner);
            alert('系统检测到异常，请重新抽取！');
            return;
        }

        // 从剩余列表中永久移除（整个抽奖过程中不会再出现）
        this.remainingParticipants.splice(randomIndex, 1);

        // 添加到已中奖者ID集合
        this.allWinnersIds.add(winner.id);

        // 添加到当前中奖者列表
        this.currentWinners.push(winner);

        // 显示中奖者
        this.displayWinner(winner);

        // 更新剩余人数显示
        this.updateRemainingCount();

        // 打印日志，便于验证
        console.log(`🎉 ${winner.name} 中奖！剩余参与者: ${this.remainingParticipants.length}人, 总中奖人数: ${this.allWinnersIds.size}人`);

        // 检查是否完成本轮抽奖
        const currentPrize = this.prizes[this.currentPrizeIndex];
        if (this.currentWinners.length >= currentPrize.count) {
            // 本轮抽奖完成
            document.getElementById('stopBtn').classList.add('hidden');
            document.getElementById('nextBtn').classList.remove('hidden');

            // 保存中奖记录
            this.allWinners[currentPrize.name] = [...this.currentWinners];

            console.log(`✅ ${currentPrize.name}抽奖完成！共${this.currentWinners.length}人中奖`);
        } else {
            // 继续下一个
            document.getElementById('startBtn').classList.remove('hidden');
            document.getElementById('stopBtn').classList.add('hidden');
        }
    }

    // 显示中奖者卡片
    displayWinner(winner) {
        const winnersDisplay = document.getElementById('winnersDisplay');

        const card = document.createElement('div');
        card.className = 'winner-card';
        card.innerHTML = `
            <div class="winner-icon">🎉</div>
            <h3>${winner.name}</h3>
            <p>${winner.department}</p>
            <p>工号: ${winner.employeeId}</p>
        `;

        winnersDisplay.appendChild(card);
    }

    // 下一轮抽奖
    nextPrize() {
        this.currentPrizeIndex++;

        if (this.currentPrizeIndex >= this.prizes.length) {
            // 所有奖项抽取完毕
            this.showAllResults();
        } else {
            // 显示下一个奖项
            this.displayCurrentPrize();
        }
    }

    // 显示所有结果
    showAllResults() {
        const allResultsDiv = document.getElementById('allResults');
        allResultsDiv.innerHTML = '';

        for (const [prizeName, winners] of Object.entries(this.allWinners)) {
            const section = document.createElement('div');
            section.className = 'result-section';

            let winnersList = '';
            winners.forEach((winner, index) => {
                winnersList += `<li>${index + 1}. ${winner.name} - ${winner.department} (${winner.employeeId})</li>`;
            });

            section.innerHTML = `
                <h3>${prizeName}</h3>
                <ul>${winnersList}</ul>
            `;

            allResultsDiv.appendChild(section);
        }

        document.getElementById('lotteryPanel').classList.add('hidden');
        document.getElementById('resultsPanel').classList.remove('hidden');
    }

    // 返回管理面板
    backToAdmin() {
        document.getElementById('lotteryPanel').classList.add('hidden');
        document.getElementById('resultsPanel').classList.add('hidden');
        document.getElementById('adminPanel').classList.remove('hidden');
    }

    // 导出结果
    exportResults() {
        let exportText = '年会抽奖结果\n';
        exportText += '='.repeat(50) + '\n\n';

        for (const [prizeName, winners] of Object.entries(this.allWinners)) {
            exportText += `${prizeName}:\n`;
            winners.forEach((winner, index) => {
                exportText += `  ${index + 1}. ${winner.name} - ${winner.department} (工号: ${winner.employeeId})\n`;
            });
            exportText += '\n';
        }

        exportText += '\n未中奖人员:\n';
        this.remainingParticipants.forEach((person, index) => {
            exportText += `  ${index + 1}. ${person.name} - ${person.department}\n`;
        });

        // 创建下载
        const blob = new Blob([exportText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `抽奖结果_${new Date().toLocaleDateString()}.txt`;
        a.click();
        URL.revokeObjectURL(url);

        alert('结果已导出！');
    }
}

// 创建全局实例
const lottery = new LotterySystem();

// 页面加载完成后的初始化
document.addEventListener('DOMContentLoaded', function() {
    console.log('年会抽奖系统已启动！');

    // 添加键盘快捷键
    document.addEventListener('keydown', function(e) {
        // 空格键控制开始/停止
        if (e.code === 'Space' && !document.getElementById('lotteryPanel').classList.contains('hidden')) {
            e.preventDefault();
            if (!lottery.isRolling && !document.getElementById('startBtn').classList.contains('hidden')) {
                lottery.startRolling();
            } else if (lottery.isRolling) {
                lottery.stopRolling();
            }
        }

        // Enter键进入下一轮
        if (e.code === 'Enter' && !document.getElementById('nextBtn').classList.contains('hidden')) {
            e.preventDefault();
            lottery.nextPrize();
        }
    });
});
