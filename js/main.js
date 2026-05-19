const images = {};
let assetsLoaded = 0;

function assetLoaded() { assetsLoaded++; }

function createAsset(src) {
    const img = new Image();
    img.src = src;
    img.onload = assetLoaded;
    img.onerror = () => {
        console.warn(`Асет не знайдено: ${src}. Використовується векторний фалбек.`);
        assetLoaded(); 
    };
    return img;
}

images.background = createAsset('assets/background.png');
images.trafficRed = createAsset('assets/traffic_red.png');
images.trafficGreen = createAsset('assets/traffic_green.png');
images.carTop = createAsset('assets/car_top.png');
images.carSide = createAsset('assets/car_side.png');
images.ambulanceTop = createAsset('assets/ambulance_top.png');
images.ambulanceSide = createAsset('assets/ambulance_side.png');

class SimulationGrid {
    constructor(width, height, cellSize) {
        this.width = width;
        this.height = height;
        this.cellSize = cellSize;
    }
    draw(ctx) {
        if (images.background.complete && images.background.naturalWidth !== 0) {
            ctx.drawImage(images.background, 0, 0, this.width, this.height);
        } else {
            ctx.fillStyle = '#22222e';
            ctx.fillRect(0, 0, this.width, this.height);
        }

        // Візуальна сітка 
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= this.width / this.cellSize; i++) {
            ctx.beginPath(); ctx.moveTo(i * this.cellSize, 0); ctx.lineTo(i * this.cellSize, this.height); ctx.stroke();
        }
        for (let j = 0; j <= this.height / this.cellSize; j++) {
            ctx.beginPath(); ctx.moveTo(0, j * this.cellSize); ctx.lineTo(this.width, j * this.cellSize); ctx.stroke();
        }
    }
}


class GameObject {
    constructor(gridX, gridY, cellSize) {
        this.gridX = gridX; 
        this.gridY = gridY; 
        this.cellSize = cellSize;
    }
    draw(ctx) {}
}

 //Чекпоінт 
class TrafficNode extends GameObject {
    constructor(gridX, gridY, cellSize) {
        super(gridX, gridY, cellSize);
        this.isGreen = false; 
        this.dialogueTriggered = false; 
    }
    draw(ctx) {
        let x = this.gridX * this.cellSize;
        let y = this.gridY * this.cellSize;
        let img = this.isGreen ? images.trafficGreen : images.trafficRed;

        if (img.complete && img.naturalWidth !== 0) {
            ctx.drawImage(img, x, y, this.cellSize, this.cellSize);
        } else {
            ctx.fillStyle = '#111';
            ctx.fillRect(x + 15, y + 5, this.cellSize - 30, this.cellSize - 10);
            ctx.beginPath();
            ctx.arc(x + this.cellSize/2, y + (this.isGreen ? 35 : 15), 8, 0, 2*Math.PI);
            ctx.fillStyle = this.isGreen ? '#00ff00' : '#ff0000';
            ctx.fill();
        }
    }
}

//Місце злочину
class CallLocation extends GameObject {
    constructor(gridX, gridY, cellSize) { super(gridX, gridY, cellSize); }
    draw(ctx) {
        let x = this.gridX * this.cellSize + this.cellSize / 2;
        let y = this.gridY * this.cellSize + this.cellSize / 2;
        ctx.beginPath(); ctx.arc(x, y, this.cellSize / 4, 0, 2 * Math.PI);
        ctx.fillStyle = '#ff4d4d'; ctx.shadowBlur = 20; ctx.shadowColor = '#ff4d4d';
        ctx.fill(); ctx.closePath(); ctx.shadowBlur = 0;
    }
}

//Швидка
class NpcVehicle extends GameObject {
    constructor(gridX, gridY, cellSize, roadPath) {
        super(gridX, gridY, cellSize);
        this.roadPath = roadPath; 
        this.currentStep = 0;
        this.isActive = false;
        this.isArrived = false;
        this.moveCooldown = 0;
        this.startX = gridX;
        this.startY = gridY;
        this.direction = 'up'; 
    }

    startResponding() {
        this.gridX = this.startX;
        this.gridY = this.startY;
        this.isActive = true;
        this.isArrived = false;
        this.currentStep = 0;
    }

    update(engine) {
        if (!this.isActive) return;
        
        if (this.currentStep >= this.roadPath.length) {
            this.isArrived = true;
            engine.checkMissionEndCondition(); 
            return;
        }

        if (this.moveCooldown > 0) {
            this.moveCooldown--;
            return;
        }

        let prevX = this.gridX;
        let prevY = this.gridY;
        
        let nextPoint = this.roadPath[this.currentStep];
        this.gridX = nextPoint.x;
        this.gridY = nextPoint.y;

        
        let dx = this.gridX - prevX;
        let dy = this.gridY - prevY;
        if (dy < 0) this.direction = 'up';
        else if (dy > 0) this.direction = 'down';
        else if (dx < 0) this.direction = 'left';
        else if (dx > 0) this.direction = 'right';

        this.currentStep++;
        this.moveCooldown = 25; 
    }

    draw(ctx) {
        if (!this.isActive) return;
        
        let x = this.gridX * this.cellSize + this.cellSize / 2;
        let y = this.gridY * this.cellSize + this.cellSize / 2;
        let size = this.cellSize;

        ctx.save(); 
        ctx.translate(x, y); 

      
        if (images.ambulanceTop.complete && images.ambulanceTop.naturalWidth !== 0) {
            if (this.direction === 'up') ctx.drawImage(images.ambulanceTop, -size/2, -size/2, size, size);
            else if (this.direction === 'down') { ctx.rotate(Math.PI); ctx.drawImage(images.ambulanceTop, -size/2, -size/2, size, size); }
            else if (this.direction === 'left') ctx.drawImage(images.ambulanceSide, -size/2, -size/2, size, size);
            else if (this.direction === 'right') { ctx.scale(-1, 1); ctx.drawImage(images.ambulanceSide, -size/2, -size/2, size, size); }
        } else {
            
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-size/4, -size/4, size/2, size/2);
            ctx.strokeStyle = '#ff0000';
            ctx.lineWidth = 2;
            ctx.strokeRect(-size/4, -size/4, size/2, size/2);
            ctx.fillStyle = '#ff0000';
            ctx.font = 'bold 14px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText( 0, 0);
        }
        ctx.restore();
    }
}

//Поліція
class Crew extends GameObject {
    constructor(gridX, gridY, cellSize) {
        super(gridX, gridY, cellSize);
        this.fuel = 100; 
        this.direction = 'down';
        this.isActive = false; 
        this.isArrived = false;
    }

    move(dx, dy, engine) {
        if (!this.isActive || this.fuel <= 0) return;

        let nextX = this.gridX + dx;
        let nextY = this.gridY + dy;

        const maxCols = engine.canvas.width / this.cellSize;
        const maxRows = engine.canvas.height / this.cellSize;
        if (nextX < 0 || nextX >= maxCols || nextY < 0 || nextY >= maxRows) return;

        if (dy === -1) this.direction = 'up';
        if (dy === 1) this.direction = 'down';
        if (dx === -1) this.direction = 'left';
        if (dx === 1) this.direction = 'right';

        // Перевірка світлофора
        if (nextX === engine.trafficNode.gridX && nextY === engine.trafficNode.gridY) {
            if (!engine.trafficNode.isGreen) {
                if (!engine.trafficNode.dialogueTriggered) {
                    this.isActive = false; 
                    engine.triggerCheckpointDialogue();
                } else {
                    engine.logEvent(`Світлофор ЧЕРВОНИЙ! Рух заблоковано.`);
                }
                return; 
            }
        }

        this.gridX = nextX;
        this.gridY = nextY;
        this.fuel -= 5; 
        if (this.fuel < 0) this.fuel = 0;

        engine.fuelDOM.textContent = `${this.fuel}%`;

        // гравець доїхав до фінальної точки 
        if (engine.activeCall && this.gridX === engine.activeCall.gridX && this.gridY === engine.activeCall.gridY) {
            this.isArrived = true;
            this.isActive = false; 
            engine.logEvent("Поліція прибула на місце виклику. Очікування завершення операції...");
            engine.checkMissionEndCondition();
        }

        // Перевірка закінчення палива
        if (this.fuel <= 0 && !this.isArrived) {
            this.isActive = false;
            engine.triggerGameOver('fuel_empty'); 
        }
    }

    draw(ctx) {
        if (!this.isActive && this.gridX === 1 && this.gridY === 1 && !this.isArrived) return; 
        
        let x = this.gridX * this.cellSize + this.cellSize / 2;
        let y = this.gridY * this.cellSize + this.cellSize / 2;
        let size = this.cellSize;

        ctx.save(); 
        ctx.translate(x, y); 

        if (images.carTop.complete && images.carTop.naturalWidth !== 0) {
            if (this.direction === 'up') ctx.drawImage(images.carTop, -size/2, -size/2, size, size);
            else if (this.direction === 'down') { ctx.rotate(Math.PI); ctx.drawImage(images.carTop, -size/2, -size/2, size, size); }
            else if (this.direction === 'left') ctx.drawImage(images.carSide, -size/2, -size/2, size, size);
            else if (this.direction === 'right') { ctx.scale(-1, 1); ctx.drawImage(images.carSide, -size/2, -size/2, size, size); }
        } else {
            ctx.fillStyle = '#0055ff';
            ctx.fillRect(-size/3, -size/3, (size/3)*2, (size/3)*2);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.strokeRect(-size/3, -size/3, (size/3)*2, (size/3)*2);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('ПОЛ', 0, 0);
        }
        ctx.restore(); 
    }
}


class GameEngine {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.cellSize = 50; 
        this.grid = new SimulationGrid(this.canvas.width, this.canvas.height, this.cellSize);

        // ПОЧАТКОВА ТОЧКА ПОЛІЦІЇ
        this.crew = new Crew(1, 1, this.cellSize);
        this.activeCall = null;
        this.ambulanceWithdrawn = false; 

        // СВІТЛОФОР НА ДОРОЗІ
        this.trafficNode = new TrafficNode(5, 4, this.cellSize);      

        // МАРШРУТ ШВИДКОЇ
        const ambulancePath = [
            {x:5, y:10}, {x:5, y:9}, {x:5, y:8}, {x:6, y:8},{x:7, y:8}, {x:8, y:8}, {x:9, y:8}, {x:10, y:8}
        ];
        this.ambulance = new NpcVehicle(10, 8, this.cellSize, ambulancePath);

        this.fuelDOM = document.getElementById('fuelStatus');
        this.logDOM = document.getElementById('eventLogs');
        this.startCallBtn = document.getElementById('startCallBtn');
        
        this.dialoguePanel = document.getElementById('dialoguePanel');
        this.dialogueTitle = document.getElementById('dialogueTitle');
        this.callerText = document.getElementById('callerText');
        this.choice1Btn = document.getElementById('choice1Btn');
        this.choice2Btn = document.getElementById('choice2Btn');

        this.startCallBtn.addEventListener('click', () => this.triggerIncomingCall());

        window.addEventListener('keydown', (e) => {
            if (!this.crew.isActive) return;
            if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].indexOf(e.code) > -1) {
                e.preventDefault();
            }
            if (e.key === 'ArrowUp') this.crew.move(0, -1, this);
            if (e.key === 'ArrowDown') this.crew.move(0, 1, this);
            if (e.key === 'ArrowLeft') this.crew.move(-1, 0, this);
            if (e.key === 'ArrowRight') this.crew.move(1, 0, this);
        });
    }

    logEvent(text) {
        const time = new Date().toLocaleTimeString();
        const newLog = document.createElement('li');
        newLog.textContent = `[${time}] ${text}`;
        this.logDOM.appendChild(newLog);
        this.logDOM.scrollTop = this.logDOM.scrollHeight;
    }

    triggerIncomingCall() {
        this.crew.gridX = 1; 
        this.crew.gridY = 1;
        this.crew.isActive = false; 
        this.crew.isArrived = false;
        this.activeCall = null;
        this.ambulanceWithdrawn = false;
        this.ambulance.isActive = false;
        this.ambulance.isArrived = false;
        this.trafficNode.isGreen = false;
        this.trafficNode.dialogueTriggered = false;
        
        this.startCallBtn.disabled = true;
        this.choice2Btn.style.display = "block"; 

        this.dialogueTitle.textContent = "Вхідний виклик!";
        this.callerText.textContent = "«Увага всім постам! Озброєний напад біля пожежної станції! Нападник може бути досі на місці. Надіслати екіпаж на перехоплення?»";
        
        this.choice1Btn.textContent = "1. Так, вислати патруль негайно.";
        this.choice2Btn.textContent = "2. Зачекати на додаткові сили спецназу.";

        this.dialoguePanel.style.display = "block"; 

        this.choice1Btn.onclick = () => this.handleDialogueChoice(1);
        this.choice2Btn.onclick = () => this.handleDialogueChoice(2);
    }

    handleDialogueChoice(choice) {
        this.dialoguePanel.style.display = "none";
        this.startCallBtn.disabled = false;
        this.crew.isActive = true;

        if (choice === 1) {
            this.crew.fuel = 100;
            this.logEvent("Поліція виїхала на місце збройного нападу.");
        } else {
            this.crew.fuel = 45; 
            this.logEvent("Час втрачено! Екіпаж виїхав із запізненням та обмеженим запасом палива.");
        }

        this.fuelDOM.textContent = `${this.crew.fuel}%`;
        this.activeCall = new CallLocation(10, 8, this.cellSize);
    }

    triggerCheckpointDialogue() {
        this.trafficNode.dialogueTriggered = true;
        this.dialoguePanel.style.display = "block";
        this.dialogueTitle.textContent = "Вхідний виклик";
        this.callerText.textContent = "«Диспетчер, ми біля світлофора. На місці нападу можуть бути поранені, викликати швидку?»";
        
        this.choice1Btn.textContent = "1. Так, терміново відправити медиків.";
        this.choice2Btn.textContent = "2. Ні, спершу проведемо зачистку самі.";

        this.choice1Btn.onclick = () => {
            this.dialoguePanel.style.display = "none";
            this.crew.isActive = true;
            this.ambulanceWithdrawn = true; 
            this.trafficNode.isGreen = true;
            this.ambulance.startResponding();
            this.logEvent("Світлофор загорівся зеленим. Швидка допомога вирушила з медичної бази.");
        };

        this.choice2Btn.onclick = () => {
            this.dialoguePanel.style.display = "none";
            this.crew.isActive = true;
            this.ambulanceWithdrawn = false; // Гравець відмовився від швидкої
            this.trafficNode.isGreen = true;
            this.logEvent("Світлофор загорівся зеленим. Поліція рухається без підтримки медиків.");
        };
    }

    checkMissionEndCondition() {
        if (!this.crew.isArrived) return; 

        if (this.ambulanceWithdrawn) {
        
            if (this.ambulance.isArrived) {
                this.triggerGameOver('success_with_ambulance');
            }
        } else {
            
            this.triggerGameOver('success_no_ambulance');
        }
    }

    triggerGameOver(status) {
        this.dialoguePanel.style.display = "block";
        this.choice2Btn.style.display = "none"; 

        if (status === 'fuel_empty') {
            this.choice1Btn.textContent = "Спробувати ще (Перезапустити)";
            this.choice1Btn.onclick = () => location.reload();
            this.dialogueTitle.textContent = "Провал!";
            this.callerText.textContent = "Місію провалено! У вас закінчилося паливо, і ви не доїхали до місця виклику. Нападник втік. Спробуйте ще!";
            this.logEvent("Провал: Паливо вичерпано.");
        } 
        else if (status === 'success_with_ambulance') {
            this.choice1Btn.textContent = "Готово (Завершити місію)";
            this.choice1Btn.onclick = () => location.reload(); 
            this.dialogueTitle.textContent = "Відмінна робота!";
            this.callerText.textContent = "Місія успішна! Ви вчасно прибули на місце збройного нападу та знешкодили злочинця, а викликана вами швидка оперативно врятувала поранених.";
            this.logEvent("УСПІХ: Злочинця затримано, поранених врятовано.");
        } 
        else if (status === 'success_no_ambulance') {
            this.choice1Btn.textContent = "Спробувати ще (Перезапустити)";
            this.choice1Btn.onclick = () => location.reload();
            this.dialogueTitle.textContent = "Місію виконано частково...";
            this.callerText.textContent = "Ви вчасно приїхали та затримали нападника, але через те, що ви не викликали швидку заздалегідь, пораненого забрали значно пізніше у тяжкому стані.";
            this.logEvent("ЧАСТКОВИЙ УСПІХ: Нападника затримано, але є тяжкі поранені.");
        }
    }

    update() {
        this.ambulance.update(this);
    }

    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.grid.draw(this.ctx); 
        this.trafficNode.draw(this.ctx); 
        if (this.activeCall) this.activeCall.draw(this.ctx);
        
        this.ambulance.draw(this.ctx);
        this.crew.draw(this.ctx); 
    }

    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }

    start() {
        this.gameLoop();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    const engine = new GameEngine();
    engine.start();
});