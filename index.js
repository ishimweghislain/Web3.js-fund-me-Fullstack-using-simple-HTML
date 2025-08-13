import { ethers } from "https://cdnjs.cloudflare.com/ajax/libs/ethers/5.7.2/ethers.esm.min.js"
import { abi, contractAddress } from "./constants.js"

const connectButton = document.getElementById("connectButton")
const fundButton = document.getElementById("fund")
const balanceButton = document.getElementById("balance")
const withdrawButton = document.getElementById("withdraw")
const ethAmountInput = document.getElementById("ethAmount")
const statusDiv = document.getElementById("status")

connectButton.addEventListener("click", connect)
fundButton.addEventListener("click", fund)
balanceButton.addEventListener("click", getBalance)
withdrawButton.addEventListener("click", withdrawFunds)
document.getElementById("owner").addEventListener("click", getOwner)

function updateStatus(message, type = "info") {
    statusDiv.innerHTML = `<p style="color:${type === "error" ? "red" : "green"}">${message}</p>`
}

async function connect() {
    if (typeof window.ethereum !== "undefined") {
        try {
            await ethereum.request({ method: "eth_requestAccounts" })
            connectButton.innerHTML = "Connected ✅"
            updateStatus("Connected to MetaMask ✅")
        } catch (error) {
            updateStatus(`Error: ${error.message}`, "error")
        }
    } else {
        connectButton.innerHTML = "Please install MetaMask ❌"
        updateStatus("MetaMask not detected ❌", "error")
    }
}

async function fund() {
    const ethAmount = ethAmountInput.value
    if (!ethAmount) {
        updateStatus("Please enter an amount to fund ❌", "error")
        return
    }

    if (typeof window.ethereum !== "undefined") {
        try {
            const provider = new ethers.providers.Web3Provider(window.ethereum)
            const signer = provider.getSigner()
            const contract = new ethers.Contract(contractAddress, abi, signer)

            const transactionResponse = await contract.fund({
                value: ethers.utils.parseEther(ethAmount),
            })

            updateStatus(`Funding with ${ethAmount} ETH...`)
            await listenForTransactionMine(transactionResponse, provider)
            updateStatus("Funding complete ✅")
        } catch (error) {
            updateStatus(`Error: ${error.message}`, "error")
        }
    } else {
        updateStatus("Please install MetaMask ❌", "error")
    }
}

async function getBalance() {
    if (typeof window.ethereum !== "undefined") {
        try {
            const provider = new ethers.providers.Web3Provider(window.ethereum)
            const balance = await provider.getBalance(contractAddress)
            updateStatus(
                `Contract balance: ${ethers.utils.formatEther(balance)} ETH ✅`,
            )
        } catch (error) {
            updateStatus(`Error: ${error.message}`, "error")
        }
    } else {
        updateStatus("Please install MetaMask ❌", "error")
    }
}

async function withdrawFunds() {
    if (typeof window.ethereum !== "undefined") {
        try {
            const provider = new ethers.providers.Web3Provider(window.ethereum)
            const signer = provider.getSigner()
            const account = await signer.getAddress()
            updateStatus(`Attempting withdrawal to account: ${account}...`)

            const contract = new ethers.Contract(contractAddress, abi, signer)
            const transactionResponse = await contract.withdraw()
            await listenForTransactionMine(transactionResponse, provider)
            updateStatus("Withdrawal complete ✅")
        } catch (error) {
            // Friendly error for non-owner
            if (
                error?.data?.message?.includes("FundMe__NotOwner") ||
                error?.error?.data?.message?.includes("FundMe__NotOwner")
            ) {
                // Show owner address for clarity
                const provider = new ethers.providers.Web3Provider(
                    window.ethereum,
                )
                const contract = new ethers.Contract(
                    contractAddress,
                    abi,
                    provider,
                )
                const owner = await contract.i_owner()
                updateStatus(
                    `❌ You are not the owner! Only the deployer (${owner}) can withdraw funds.`,
                    "error",
                )
            } else {
                updateStatus(`Error: ${error.message}`, "error")
            }
        }
    } else {
        updateStatus("Please install MetaMask ❌", "error")
    }
}

async function getOwner() {
    if (typeof window.ethereum !== "undefined") {
        const provider = new ethers.providers.Web3Provider(window.ethereum)
        const contract = new ethers.Contract(contractAddress, abi, provider)
        const owner = await contract.i_owner() // public owner variable
        updateStatus(`Contract owner: ${owner} ✅`)
    } else {
        updateStatus("Please install MetaMask ❌", "error")
    }
}

function listenForTransactionMine(transactionResponse, provider) {
    return new Promise((resolve) => {
        provider.once(transactionResponse.hash, (transactionReceipt) => {
            resolve()
        })
    })
}
