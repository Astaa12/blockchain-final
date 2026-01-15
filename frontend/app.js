class VotingApp {
    constructor() {
        this.provider = null;
        this.contract = null;
        this.currentAccount = null;
        this.accounts = [];
        this.candidates = [];
        this.init();
    }

    async init() {
        console.log('Initializing Voting App...');
        try {
            await this.connectToBlockchain();
            await this.loadAccounts();
            await this.setupEventListeners();
            await this.loadCandidates();
            await this.loadResults();
            this.updateConnectionStatus(true);
        } catch (error) {
            console.error('Failed to initialize app:', error);
            this.updateConnectionStatus(false, error.message);
        }
    }

    async connectToBlockchain() {
        console.log('Connecting to blockchain...');
        
        // check if ethers available
        if (typeof ethers === 'undefined') {
            throw new Error('Ethers library not loaded. Please check your internet connection or try refreshing the page.');
        }
        
        // connect to hardhat local network
        this.provider = new ethers.providers.JsonRpcProvider('http://127.0.0.1:8545');
        
        // test
        const network = await this.provider.getNetwork();
        console.log('Connected to network:', network);

        // initialize contract
        if (typeof CONTRACT_ADDRESS === 'undefined' || typeof CONTRACT_ABI === 'undefined') {
            throw new Error('Contract not deployed. Please run the deployment script first.');
        }

        this.contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, this.provider);
        console.log('Contract initialized at:', CONTRACT_ADDRESS);
    }

    async loadAccounts() {
        console.log('Loading accounts...');
        
        // get accounts from hardhat
        this.accounts = await this.provider.listAccounts();
        console.log('Found accounts:', this.accounts);

        // account selector
        const accountSelect = document.getElementById('accountSelect');
        accountSelect.innerHTML = '<option value="">Select an account to login...</option>';
        
        this.accounts.forEach((account, index) => {
            const option = document.createElement('option');
            option.value = account;
            option.textContent = `Account ${index + 1}: ${account.slice(0, 8)}...${account.slice(-6)}`;
            accountSelect.appendChild(option);
        });

        accountSelect.disabled = false;
    }

    setupEventListeners() {
        // select account
        document.getElementById('accountSelect').addEventListener('change', (e) => {
            this.selectAccount(e.target.value);
        });
    }

    async selectAccount(accountAddress) {
        if (!accountAddress) {
            this.currentAccount = null;
            this.updateAccountInfo();
            return;
        }

        console.log('Selecting account:', accountAddress);
        this.currentAccount = accountAddress;
        
        // create signer for the account
        const signer = this.provider.getSigner(accountAddress);
        this.contract = this.contract.connect(signer);

        await this.updateAccountInfo();
        await this.checkVotingStatus();
    }

    async updateAccountInfo() {
        const accountInfoDiv = document.getElementById('accountInfo');
        
        if (!this.currentAccount) {
            accountInfoDiv.classList.add('hidden');
            return;
        }

        // account balance
        const balance = await this.provider.getBalance(this.currentAccount);
        const balanceEth = ethers.utils.formatEther(balance);

        // check if account voted
        const hasVoted = await this.contract.hasAddressVoted(this.currentAccount);

        // UI update
        document.getElementById('currentAccount').textContent = 
            `${this.currentAccount.slice(0, 8)}...${this.currentAccount.slice(-6)}`;
        document.getElementById('accountBalance').textContent = parseFloat(balanceEth).toFixed(4);
        document.getElementById('votingStatus').textContent = hasVoted ? ' Already Voted' : ' Can Vote';

        accountInfoDiv.classList.remove('hidden');
    }

    async checkVotingStatus() {
        if (!this.currentAccount) return;

        const hasVoted = await this.contract.hasAddressVoted(this.currentAccount);
        const votingSection = document.getElementById('votingSection');
        const votingDisabled = document.getElementById('votingDisabled');

        if (hasVoted) {
            votingSection.classList.add('hidden');
            votingDisabled.classList.remove('hidden');
            votingDisabled.innerHTML = `
                <strong> Vote Already Cast</strong>
                <p>You have already voted in this election. Thank you for participating!</p>
            `;
        } else {
            votingSection.classList.remove('hidden');
            votingDisabled.classList.add('hidden');
            await this.loadVotingCandidates();
        }
    }

    async loadCandidates() {
        console.log('Loading candidates...');
        try {
            this.candidates = await this.contract.getAllCandidates();
            console.log('Candidates loaded:', this.candidates);
        } catch (error) {
            console.error('Error loading candidates:', error);
            this.candidates = [];
        }
    }

    async loadVotingCandidates() {
        const candidatesList = document.getElementById('candidatesList');
        candidatesList.innerHTML = '';

        if (this.candidates.length === 0) {
            candidatesList.innerHTML = '<p>No candidates available for voting.</p>';
            return;
        }

        this.candidates.forEach((candidate, index) => {
            const candidateCard = document.createElement('div');
            candidateCard.className = 'candidate-card';
            candidateCard.innerHTML = `
                <h3>${candidate.name}</h3>
                <p>Current Votes: <span class="vote-count">${candidate.voteCount.toString()}</span></p>
                <button class="btn success" onclick="votingApp.vote(${index})">
                    Vote for ${candidate.name}
                </button>
            `;
            candidatesList.appendChild(candidateCard);
        });
    }

    async vote(candidateIndex) {
        if (!this.currentAccount) {
            alert('Please select an account first!');
            return;
        }

        try {
            this.showLoading(true);
            
            console.log(`Voting for candidate ${candidateIndex}...`);
            const tx = await this.contract.vote(candidateIndex);
            
            console.log('Transaction sent:', tx.hash);
            await tx.wait();
            
            console.log('Vote recorded successfully!');
            
            // UI update
            await this.updateAccountInfo();
            await this.checkVotingStatus();
            await this.loadResults();
            
            alert(`Vote cast successfully for ${this.candidates[candidateIndex].name}!`);
            
        } catch (error) {
            console.error('Error voting:', error);
            let errorMessage = 'Failed to cast vote.';
            
            if (error.message.includes('You have already voted')) {
                errorMessage = 'You have already voted in this election!';
            } else if (error.message.includes('Invalid candidate index')) {
                errorMessage = 'Invalid candidate selected.';
            }
            
            alert(errorMessage);
        } finally {
            this.showLoading(false);
        }
    }

    async loadResults() {
        console.log('Loading results...');
        
        try {
            // reload candidates to get vote counts
            await this.loadCandidates();
            
            const resultsContainer = document.getElementById('resultsContainer');
            resultsContainer.innerHTML = '';

            if (this.candidates.length === 0) {
                resultsContainer.innerHTML = '<p>No voting results available yet.</p>';
                return;
            }

            // total votes
            const totalVotes = this.candidates.reduce((sum, candidate) => 
                sum + parseInt(candidate.voteCount.toString()), 0);

            // display results
            this.candidates.forEach((candidate, index) => {
                const votes = parseInt(candidate.voteCount.toString());
                const percentage = totalVotes > 0 ? (votes / totalVotes * 100).toFixed(1) : 0;

                const resultCard = document.createElement('div');
                resultCard.className = 'candidate-card';
                resultCard.innerHTML = `
                    <h3>${candidate.name}</h3>
                    <div class="vote-count">${votes} votes</div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percentage}%">
                            ${percentage}%
                        </div>
                    </div>
                `;
                resultsContainer.appendChild(resultCard);
            });

            const totalVotesDiv = document.createElement('div');
            totalVotesDiv.className = 'status';
            totalVotesDiv.innerHTML = `<strong>Total Votes Cast: ${totalVotes}</strong>`;
            resultsContainer.appendChild(totalVotesDiv);

        } catch (error) {
            console.error('Error loading results:', error);
            document.getElementById('resultsContainer').innerHTML = 
                '<div class="status error">Error loading results. Please try again.</div>';
        }
    }

    updateConnectionStatus(connected, errorMessage = '') {
        const statusDiv = document.getElementById('connectionStatus');
        
        if (connected) {
            statusDiv.className = 'status';
            statusDiv.innerHTML = `
                <strong> Connected to Blockchain</strong>
                <p>Successfully connected to Hardhat local network</p>
            `;
        } else {
            statusDiv.className = 'status error';
            statusDiv.innerHTML = `
                <strong> Connection Failed</strong>
                <p>${errorMessage || 'Could not connect to blockchain. Make sure Hardhat is running.'}</p>
            `;
        }
    }

    showLoading(show) {
        const loadingIndicator = document.getElementById('loadingIndicator');
        loadingIndicator.style.display = show ? 'block' : 'none';
    }
}

function loadResults() {
    if (window.votingApp) {
        window.votingApp.loadResults();
    }
}

function vote(candidateIndex) {
    if (window.votingApp) {
        window.votingApp.vote(candidateIndex);
    }
}

// wait for load
function initializeWhenReady() {
    if (typeof ethers === 'undefined') {
        console.log('Waiting for ethers to load...');
        setTimeout(initializeWhenReady, 100);
        return;
    }
    
    console.log('Ethers loaded successfully!');
    window.votingApp = new VotingApp();
}

// init the app
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, checking for ethers...');
    initializeWhenReady();
});

if (typeof module !== 'undefined' && module.exports) {
    module.exports = VotingApp;
}
