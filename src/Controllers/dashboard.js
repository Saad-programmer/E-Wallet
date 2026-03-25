import { getbeneficiaries, finduserbyaccount, findbeneficiarieByid, checkPaymentM as dbCheckPaymentM, hasPaymentMethod as dbHasPaymentMethod } from "../Model/database.js";

const user = JSON.parse(sessionStorage.getItem("currentUser"));

// DOM elements
const greetingName = document.getElementById("greetingName");
const currentDate = document.getElementById("currentDate");
const solde = document.getElementById("availableBalance");
const incomeElement = document.getElementById("monthlyIncome");
const expensesElement = document.getElementById("monthlyExpenses");
const activecards = document.getElementById("activeCards");
const transactionsList = document.getElementById("recentTransactionsList");
const transferBtn = document.getElementById("quickTransfer");
const transferSection = document.getElementById("transferPopup");
const closeTransferBtn = document.getElementById("closeTransferBtn");
const cancelTransferBtn = document.getElementById("cancelTransferBtn");
const beneficiarySelect = document.getElementById("beneficiary");
const sourceCard = document.getElementById("sourceCard");
const submitTransferBtn = document.getElementById("submitTransferBtn");

const rechargeBtn = document.getElementById("quickTopup");
const rechargeSection = document.getElementById("rechargerPopup");
const closeRechargBtn = document.getElementById("closeRechargeBtn");
const cancelRechargeBtn= document.getElementById("cancelRechargeBtn");
const sourceCardRecharge = document.getElementById("sourceCardRecharge");
const submitRechargerBtn = document.getElementById("submitRechargerBtn");


const DemanderBtn = document.getElementById("quickRequest");
const DemanderSection = document.getElementById("demanderPopup");
const closeDemanderBtn = document.getElementById("closeDemanderBtn");
const canceldemander= document.getElementById("cancelDemanderBtn");
const submitDemanderBtn = document.getElementById("submitDemanderBtn");

//amountDemand

// Guard
if (!user) {
  alert("User not authenticated");
  window.location.href = "/index.html";
}

// Events
transferBtn.addEventListener("click", handleTransfersection);
closeTransferBtn.addEventListener("click", closeTransfer);
cancelTransferBtn.addEventListener("click", closeTransfer);
submitTransferBtn.addEventListener("click", handleTransfer);

rechargeBtn.addEventListener("click", handleRechargesection);
closeRechargBtn.addEventListener("click", closeRecharge);
cancelRechargeBtn.addEventListener("click", closeRecharge);
submitRechargerBtn.addEventListener("click", handleRecharge);

DemanderBtn.addEventListener("click", handleRechargesection);
closeRechargBtn.addEventListener("click", closeRecharge);
cancelRechargeBtn.addEventListener("click", closeRecharge);
submitRechargerBtn.addEventListener("click", handleRecharge);


// Retrieve dashboard data
const getDashboardData = () => {
  const monthlyIncome = user.wallet.transactions
    .filter(t => t.type === "credit")
    .reduce((total, t) => total + t.amount, 0);

  const monthlyExpenses = user.wallet.transactions
    .filter(t => t.type === "debit")
    .reduce((total, t) => total + t.amount, 0);

  return {
    userName: user.name,
    currentDate: new Date().toLocaleDateString("fr-FR"),
    availableBalance: `${user.wallet.balance} ${user.wallet.currency}`,
    activeCards: user.wallet.cards.length,
    monthlyIncome: `${monthlyIncome} MAD`,
    monthlyExpenses: `${monthlyExpenses} MAD`,
  };
};

function renderDashboard() {
  const dashboardData = getDashboardData();
  if (dashboardData) {
    greetingName.textContent = dashboardData.userName;
    currentDate.textContent = dashboardData.currentDate;
    solde.textContent = dashboardData.availableBalance;
    incomeElement.textContent = dashboardData.monthlyIncome;
    expensesElement.textContent = dashboardData.monthlyExpenses;
    activecards.textContent = dashboardData.activeCards;
  }
  
  // Display transactions
  transactionsList.innerHTML = "";
  user.wallet.transactions.forEach(transaction => {
    const transactionItem = document.createElement("div");
    transactionItem.className = "transaction-item";
    transactionItem.innerHTML = `
      <div>${transaction.date}</div>
      <div>${transaction.amount} MAD</div>
      <div>${transaction.type}</div>
    `;
    transactionsList.appendChild(transactionItem);
  });
}

renderDashboard();
// ************************** Transfer popup **************************//
function closeTransfer() {
  transferSection.classList.remove("active");
  document.body.classList.remove("popup-open");
}

function handleTransfersection() {
  transferSection.classList.add("active");
  document.body.classList.add("popup-open");
}

// Beneficiaries
const beneficiaries = getbeneficiaries(user.id);

function renderBeneficiaries() {
  beneficiaries.forEach((beneficiary) => {
    const option = document.createElement("option");
    option.value = beneficiary.id;
    option.textContent = beneficiary.name;
    beneficiarySelect.appendChild(option);
  });
}
renderBeneficiaries();

function renderCards() {
  user.wallet.cards.forEach((card) => {
    const option = document.createElement("option");
    option.value = card.numcards;
    option.textContent = card.type + "****" + card.numcards;
    sourceCard.appendChild(option);
  });
}
renderCards();







// ************************************** TRANSFER WITH PROMISES **************************************//

function checkUser(numcompte) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const beneficiary = finduserbyaccount(numcompte);
      if (beneficiary) {
        resolve(beneficiary); 
      } else {
        reject("Beneficiary not found"); 
      }
    }, 2000);
  });
}

function checkSolde(expediteur, amount) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (expediteur.wallet.balance >= amount) {
        resolve("Sufficient balance"); 
      } else {
        reject("Insufficient balance"); 
      }
    }, 3000);
  });
}

function updateSolde(expediteur, destinataire, amount) {
  return new Promise((resolve) => {
    setTimeout(() => {
      expediteur.wallet.balance -= amount; 
      destinataire.wallet.balance += amount; 
      resolve("Update balance done"); 
    }, 200);
  });
}

function addtransactions(expediteur, destinataire, amount) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const debit = {
        id: Date.now(),
        type: "debit",
        amount: amount,
        date: new Date().toLocaleDateString(),
        to: destinataire.name,
      };
      
      const credit = {
        id: Date.now() + 1,
        type: "credit",
        amount: amount,
        date: new Date().toLocaleDateString(),
        from: expediteur.name,
      };
      
      expediteur.wallet.transactions.push(debit);
      destinataire.wallet.transactions.push(credit);
      
      resolve("Transaction added successfully"); 
    }, 3000);
  });
}

function transfer(expediteur, numcompte, amount) {
  console.log("\n=== STARTING TRANSFER ===");
  
  checkUser(numcompte)
    .then((destinataire) => {
      console.log("Step 1: Benefiiaire trouve :", destinataire.name);
      
      return checkSolde(expediteur, amount)
        .then((soldemessage) => {
          console.log("Step 2:", soldemessage);
          return { destinataire, soldemessage };
        });
    })
    .then(({ destinataire, soldemessage }) => {
      return updateSolde(expediteur, destinataire, amount)
        .then((updatemessage) => {
          console.log("Step 3:", updatemessage);
          return destinataire;
        });
    })
    .then((destinataire) => {
      return addtransactions(expediteur, destinataire, amount)
        .then((transactionMessage) => {
          console.log("Step 4:", transactionMessage);
          console.log(`Transfer of ${amount} MAD completed successfully`);
          
          renderDashboard();
        });
    })
    .catch((error) => {
      console.error("Transfer failed:", error);
      alert(`Transfer failed: ${error}`);
    });
}

function handleTransfer(e) {
  e.preventDefault();
  
  const beneficiaryId = document.getElementById("beneficiary").value;
  const beneficiaryAccount = findbeneficiarieByid(user.id, beneficiaryId).account;
  const amount = Number(document.getElementById("amount").value);
  
  if (!amount || amount <= 0) {
    alert("Entrer somme valide");
    return;
  }
  
  transfer(user, beneficiaryAccount, amount);
  
  closeTransfer();
  
  document.getElementById("amount").value = "";
}






// ************************************** Recharger popup **************************************//
function handleRechargesection() {
  rechargeSection.classList.add("active");
  document.body.classList.add("popup-open");
}

function closeRecharge() {
  rechargeSection.classList.remove("active");
  document.body.classList.remove("popup-open");
}

function hasPaymentMethod(userId) {
  return dbHasPaymentMethod(userId);
}

function hasCards(userId) {
  return new Promise((resolve,reject)=>{
    setTimeout(() => {
      const hasPay = hasPaymentMethod(userId);
    if(hasPay){
      resolve("User has Cards");
    }else{
      reject("No Cards found");
    }
    },100)

  })
    
}

function checkPaymentM(numcard,userID){
  return dbCheckPaymentM(numcard, userID);
}

function checkMethodePay(numCard, userID){
  return new Promise((resolve,reject)=>{
    setTimeout(()=>{
      const hasPayM = checkPaymentM(numCard,userID);
      if(hasPayM){
        resolve("Valid Card");
      }else{
        reject("Card Invalide");
      }
    },100)
  })
}


function typeVerifiy(){
  let random = Math.floor(Math.random() * 100);
  return random;
  }


function ajoutTransaction(numCard,user,amount){
  let type = typeVerifiy();
  return new Promise((resolve,reject)=>{
    setTimeout(()=>{

      if(type > 12){
        user.wallet.balance += amount;
        user.wallet.cards.find((c) => c.numcards === numCard).balance += amount;
        const recharge = {
          id: Date.now(),
          type: "recharge",
          amount: amount,
          date: new Date().toLocaleDateString(),
          from: numCard,
          to: "me",
        };
        user.wallet.transactions.push(recharge);
        resolve("Transaction added successfully");
      }else{
        const credit = {
          id: Date.now(),
          type: "echoue",
          amount: amount,
          date: new Date().toLocaleDateString(),
          from: numCard,
        };
        user.wallet.transactions.push(credit);
        resolve("Transaction added successfully");
      }
    },100)
  })
}

function handleRecharge(e) {
  e.preventDefault();
  
  const numCard = document.getElementById("sourceCardRecharge").value;
  const amount = Number(document.getElementById("amountRecharge").value);
  
  if (!amount || amount <= 0) {
    alert("Entrer somme valide");
    return;
  }
  
  hasCards(user.id)
  .then((message)=>{
    console.log(message);
    return checkMethodePay(numCard,user.id);
  })
  .then((message)=>{
    console.log(message);
    return ajoutTransaction(numCard,user,amount);
  })
  .then((message)=>{
    console.log(message);
    renderDashboard();
  })
  .catch((error)=>{
    console.log(error);
  })
  
  closeRecharge();
  
  document.getElementById("amountRecharge").value = "";
}


function renderCards2() {
  user.wallet.cards.forEach((card) => {
    const option = document.createElement("option");
    option.value = card.numcards;
    option.textContent = card.type + "****" + card.numcards;
    sourceCardRecharge.appendChild(option);
  });
}
renderCards2();