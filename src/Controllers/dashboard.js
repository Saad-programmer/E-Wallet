import { getbeneficiaries, finduserbyaccount, findbeneficiarieByid } from "../Model/database.js";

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

// verification d eistance du beneficaire en retournant promesse
function checkUser(numcompte) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const beneficiary = finduserbyaccount(numcompte);
      if (beneficiary) {
        resolve(beneficiary); // Success: we found the beneficiary
      } else {
        reject("Beneficiary not found"); // Failure: beneficiary doesn't exist
      }
    }, 2000);
  });
}

// verification de balance en retoutnant une promesse
function checkSolde(expediteur, amount) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (expediteur.wallet.balance >= amount) {
        resolve("Sufficient balance"); // Success: enough money
      } else {
        reject("Insufficient balance"); // Failure: not enough money
      }
    }, 3000);
  });
}

// mise a jour de balance en retournant une promesse
function updateSolde(expediteur, destinataire, amount) {
  return new Promise((resolve) => {
    setTimeout(() => {
      expediteur.wallet.balance -= amount; // Take money from sender
      destinataire.wallet.balance += amount; // Give money to receiver
      resolve("Update balance done"); // Always succeeds
    }, 200);
  });
}

// ajout des transactions en retournant une promesse
function addtransactions(expediteur, destinataire, amount) {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Create debit transaction for sender
      const debit = {
        id: Date.now(),
        type: "debit",
        amount: amount,
        date: new Date().toLocaleDateString(),
        to: destinataire.name,
      };
      
      // creation credit transaction pour receiver
      const credit = {
        id: Date.now() + 1,
        type: "credit",
        amount: amount,
        date: new Date().toLocaleDateString(),
        from: expediteur.name,
      };
      
      // ajout des transactions au wallet
      expediteur.wallet.transactions.push(debit);
      destinataire.wallet.transactions.push(credit);
      
      resolve("Transaction added successfully"); // Always succeeds
    }, 3000);
  });
}

// Main transfer function using Promise chaining
function transfer(expediteur, numcompte, amount) {
  console.log("\n=== STARTING TRANSFER ===");
  
  // Step 1: Check if beneficiary exists
  checkUser(numcompte)
    .then((destinataire) => {
      console.log("Step 1: Beneficiary found -", destinataire.name);
      
      // Step 2: Check if balance is sufficient
      return checkSolde(expediteur, amount)
        .then((soldemessage) => {
          console.log("Step 2:", soldemessage);
          // Return both destinataire and the success message for the next step
          return { destinataire, soldemessage };
        });
    })
    .then(({ destinataire, soldemessage }) => {
      // Step 3: Update both wallets
      return updateSolde(expediteur, destinataire, amount)
        .then((updatemessage) => {
          console.log("Step 3:", updatemessage);
          // Return destinataire for the next step
          return destinataire;
        });
    })
    .then((destinataire) => {
      // Step 4: Add transaction records
      return addtransactions(expediteur, destinataire, amount)
        .then((transactionMessage) => {
          console.log("Step 4:", transactionMessage);
          console.log(`✅ Transfer of ${amount} MAD completed successfully!`);
          
          // Refresh the dashboard to show updated balance and transactions
          renderDashboard();
        });
    })
    .catch((error) => {
      // Handle any error that occurs in any step
      console.error("❌ Transfer failed:", error);
      alert(`Transfer failed: ${error}`);
    });
}

// Handle the transfer button click
function handleTransfer(e) {
  e.preventDefault();
  
  // Get values from the form
  const beneficiaryId = document.getElementById("beneficiary").value;
  const beneficiaryAccount = findbeneficiarieByid(user.id, beneficiaryId).account;
  const amount = Number(document.getElementById("amount").value);
  
  // Validate amount
  if (!amount || amount <= 0) {
    alert("Please enter a valid amount");
    return;
  }
  
  // Start the transfer process
  transfer(user, beneficiaryAccount, amount);
  
  // Close the popup after starting transfer
  closeTransfer();
  
  // Clear the amount input
  document.getElementById("amount").value = "";
}