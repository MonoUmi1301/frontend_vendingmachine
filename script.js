let selectedProduct = null;
let currentCash = 0;
let timeoutId = null;
let remainingDisplay = 0;
let animationId = null;

let customerPointsDB = {};

function loadStock() {
    const storedStock = JSON.parse(localStorage.getItem("productStock")) || {};
    products.forEach(p => {
        if (storedStock[p.id] !== undefined) {
            p.stock = storedStock[p.id];
        }
    });
}

function saveStock() {
    const stockData = {};
    products.forEach(p => stockData[p.id] = p.stock);
    localStorage.setItem("productStock", JSON.stringify(stockData));
}

function loadPoints() {
    const storedDB = localStorage.getItem("customerPointsDB");
    customerPointsDB = storedDB ? JSON.parse(storedDB) : {};
}

function savePointsDB() {
    localStorage.setItem("customerPointsDB", JSON.stringify(customerPointsDB));
}

function updatePointsDisplay() {
  
}

function appendDigit(digit) {
    const input = document.getElementById('postPurchasePhoneInput');
    if (input && input.value.length < 10) {
        input.value += digit;
    }
}

function deleteDigit() {
    const input = document.getElementById('postPurchasePhoneInput');
    if (input) {
        input.value = input.value.slice(0, -1);
    }
}

function showPopup(msg) {
    const popup = document.getElementById("popup");
    const popupMsg = document.getElementById("popupMsg");
    if (!popup || !popupMsg) return;

    popupMsg.innerHTML = `<p>${msg}</p>`;
    closePostPurchasePopup(); 

    popup.classList.remove("hidden");
    
    setTimeout(() => {
        if (!popup.classList.contains("hidden")) {
            closePopup();
        }
    }, 3000); 
}

function closePopup() {
    const popup = document.getElementById("popup");
    if (popup) {
        popup.classList.add("hidden");
        const popupMsg = document.getElementById("popupMsg");
        if (popupMsg) popupMsg.innerHTML = '';
    }
}

function closePostPurchasePopup() {
    const popup = document.getElementById("postPurchasePopup");
    if (popup) {
        popup.classList.add("hidden");
        const popupMsg = document.getElementById("postPurchasePopupMsg");
        if (popupMsg) popupMsg.innerHTML = ''; 
    }
}

function showPostPurchasePopup(pointsEarned, change) {
    const popup = document.getElementById("postPurchasePopup");
    const popupMsg = document.getElementById("postPurchasePopupMsg");
    if (!popup || !popupMsg) return;

    closePopup(); 
    
    let msg = `✅ รับ${selectedProduct.name} สำเร็จ! ได้รับคะแนนสะสม ${pointsEarned} คะแนน!`;
    if (change > 0) {
        msg = `✅ รับ${selectedProduct.name} สำเร็จ! ทอนเงิน ฿${change} บาท<br>✅ ได้รับคะแนนสะสม ${pointsEarned} คะแนน!`;
    }
    const htmlContent = `
    <div class="custom-popup">
        <p class="final-message">${msg}</p>
        <p>ต้องการสะสมคะแนนหรือไม่? กรุณากรอกเบอร์โทรศัพท์ 10 หลัก</p>

        <input type="tel" id="postPurchasePhoneInput" placeholder="0XXXXXXXXX" maxlength="10" readonly>

        <div id="numpad" class="numpad-grid">
            <button onclick="appendDigit('1')">1</button>
            <button onclick="appendDigit('2')">2</button>
            <button onclick="appendDigit('3')">3</button>
            <button onclick="appendDigit('4')">4</button>
            <button onclick="appendDigit('5')">5</button>
            <button onclick="appendDigit('6')">6</button>
            <button onclick="appendDigit('7')">7</button>
            <button onclick="appendDigit('8')">8</button>
            <button onclick="appendDigit('9')">9</button>
            <button onclick="appendDigit('0')">0</button>
            <button onclick="deleteDigit()">ลบ</button>
        </div>

        <div style="display: flex; gap: 10px; justify-content: center; margin-top: 15px;">
            <button onclick="savePointsPostPurchase(${pointsEarned})">บันทึกคะแนน</button>
            <button onclick="redirectHome()" class="skip-button">ไม่สะสม/ข้าม</button>
        </div>
        <p class="status-message" style="margin-top: 10px;"></p>
    </div>
    `;

    popupMsg.innerHTML = htmlContent;
    popup.classList.remove("hidden");
}

function savePointsPostPurchase(pointsEarned) {
    const phoneInput = document.getElementById('postPurchasePhoneInput');
    const phone = phoneInput.value.trim();
    const popupMsg = document.getElementById("postPurchasePopupMsg"); 
    const statusArea = popupMsg.querySelector('.status-message');
    
    if (!/^\d{10}$/.test(phone)) {
        if(statusArea) {
            statusArea.style.color = 'red';
            statusArea.innerText = '❌ กรุณาระบุเบอร์โทร 10 หลักให้ครบถ้วน';
        }
        return;
    }

    customerPointsDB[phone] = (customerPointsDB[phone] || 0) + pointsEarned;
    savePointsDB();
    
    localStorage.setItem("lastPhoneUsed", phone);
    updatePointsDisplay(); 
    
    const finalContent = `
        <p>✅ บันทึกคะแนนสำเร็จ!</p>
        <div class="final-points-message">
            คะแนนรวมของเบอร์ ${phone}: 🌟 ${customerPointsDB[phone]} คะแนน
        </div>
        <button onclick="redirectHome()">ตกลง</button>
    `;

    popupMsg.innerHTML = finalContent;
}

function redirectHome() {
    closePostPurchasePopup(); 
    closePopup();
    window.location.href = "index.html";
}

function updateStockDisplay() {
    const stockEl = document.getElementById("productStock");
    if (selectedProduct && stockEl) {
        stockEl.innerText = `คงเหลือ: ${selectedProduct.stock}`;
    }
}

function checkStockBeforePurchase() {
    if (!selectedProduct) return false;
    if (selectedProduct.stock <= 0) {
        showPopup(`❌ ${selectedProduct.name} หมดสต็อกแล้ว`);
        return false;
    }
    return true;
}

function insertCash(amount) {
    currentCash += amount;
    const moneyBar = document.getElementById("moneyBar");
    if (moneyBar) moneyBar.innerText = `฿${currentCash}`;

    const remaining = Math.max(selectedProduct.price - currentCash, 0);
    animateRemaining(remaining);
    resetTimer(); 

    if (currentCash >= selectedProduct.price) {
        const change = currentCash - selectedProduct.price;
        const pointsEarned = selectedProduct.price; 
        
        selectedProduct.stock--;
        saveStock(); 
        
        showPostPurchasePopup(pointsEarned, change);
        
        resetCash();
        clearTimeout(timeoutId);
    }
}

function choosePromptPay() {
    if (!checkStockBeforePurchase()) return;
    const phoneNumber = "0989390166"; 
    const qrUrl = `https://promptpay.io/${phoneNumber}/${selectedProduct.price}.png`;
    const qrImage = document.getElementById("qrImage");
    const qrAmount = document.getElementById("qrAmount");
    if (qrImage) qrImage.src = qrUrl;
    if (qrAmount) qrAmount.innerText = `จำนวนเงิน: ฿${selectedProduct.price}`;
    document.getElementById("qrBox")?.classList.remove("hidden");
    document.getElementById("cashBox")?.classList.add("hidden");
    updateStatus("สแกนจ่าย PromptPay");
    resetTimer();
}

function confirmPromptPay() {
    const pointsEarned = selectedProduct.price;
    
    selectedProduct.stock--;
    saveStock();
    updateStockDisplay();
    
    showPostPurchasePopup(pointsEarned, 0);
    clearTimeout(timeoutId);
}

function chooseCash() {
    if (!checkStockBeforePurchase()) return;
    document.getElementById("cashBox")?.classList.remove("hidden");
    document.getElementById("qrBox")?.classList.add("hidden");
    resetCash();
    remainingDisplay = selectedProduct.price;
    updateStatus(`ต้องจ่ายอีก ฿${remainingDisplay}`);
    resetTimer();
}

function cancelPurchase() {
    let msg = `❌ ยกเลิกการซื้อ`;
    if (currentCash > 0) {
        msg += ` คืนเงิน ฿${currentCash}`;
    }
    showPopup(msg);
    resetCash();
    clearTimeout(timeoutId);
    setTimeout(() => {
        window.location.href = "index.html";
    }, 2000);
}

function resetCash() {
    currentCash = 0;
    const moneyBar = document.getElementById("moneyBar");
    if (moneyBar) moneyBar.innerText = "฿0";
}

function updateStatus(msg) {
    const statusEl = document.getElementById("statusMsg");
    if (statusEl) statusEl.innerText = msg;
}

function resetTimer() {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
        let returnChange = currentCash;
        let msg = `⌛ หมดเวลา ทำรายการไม่สำเร็จ`;
        
        if (returnChange > 0) {
            msg = `⌛ หมดเวลา คืนเงิน ฿${returnChange}`;
            resetCash();
        }
        
        showPopup(msg);
        
        setTimeout(() => {
            window.location.href = "index.html";
        }, 2000);
        
    }, 30000);
}

function animateRemaining(target) {
    cancelAnimationFrame(animationId);
    function step() {
        if (remainingDisplay !== target) {
            const diff = target - remainingDisplay;
            remainingDisplay += Math.sign(diff) * Math.ceil(Math.abs(diff) / 5);
            updateStatus(remainingDisplay > 0 ? `ต้องจ่ายอีก ฿${remainingDisplay}` : `ครบแล้ว`);
            animationId = requestAnimationFrame(step);
        }
    }
    animationId = requestAnimationFrame(step);
}

window.addEventListener("DOMContentLoaded", () => {
    loadStock();
    loadPoints(); 
    updatePointsDisplay(); 

    if (document.getElementById("productList")) {
        const list = document.getElementById("productList");
        list.innerHTML = "";
        products.forEach(p => {
            const card = document.createElement("div");
            let cardClass = "product-card";
            let cardContent = `
                <div class="product-container">
                    <img class="product-image" src="${p.image}" alt="${p.name}" />
                </div>
                <h3>${p.name}</h3>
                <p>ราคา: ฿${p.price}</p>
                <p>คงเหลือ: ${p.stock}</p>
            `;

            if (p.stock <= 0) {
                cardClass += " out-of-stock";
                cardContent += `<div class="out-of-stock-overlay"><span>สินค้าหมด</span></div>`;
            }

            card.className = cardClass;
            card.innerHTML = cardContent;
            
            if (p.stock <= 0) {
                const overlay = card.querySelector(".out-of-stock-overlay");
                overlay.addEventListener("click", (e) => {
                    e.stopPropagation(); 
                    showPopup(`❌ ${p.name} หมดสต็อกแล้ว`);
                });
            }
            card.addEventListener("click", () => {
                if (p.stock > 0) {
                    window.location.href = `payment.html?id=${p.id}`;
                }
            });

            list.appendChild(card);
        });
    }

    if (document.getElementById("productImage")) {
        const params = new URLSearchParams(window.location.search);
        const id = parseInt(params.get("id"));
        selectedProduct = products.find(p => p.id === id);
        if (!selectedProduct) return;

        document.getElementById("productName").innerText = selectedProduct.name;
        document.getElementById("productImage").src = selectedProduct.image;
        document.getElementById("productPrice").innerText = `ราคา: ฿${selectedProduct.price}`;
        updateStockDisplay();
    }
});
