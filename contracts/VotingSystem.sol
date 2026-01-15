// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract VotingSystem {
    struct Candidate {
        string name;
        uint256 voteCount;
    }
    
    Candidate[] public candidates;
    
    // tracking if address has voted
    mapping(address => bool) public hasVoted;
    
    event VoteCast(address voter, uint256 candidateIndex);
    event CandidateAdded(string name, uint256 candidateIndex);
    
    // owner of the contract
    address public owner;
    
    constructor() {
        owner = msg.sender;
    }
    
    // restrict access to owner
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can perform this action");
        _;
    }
    
    // add candidate
    function addCandidate(string memory _name) public onlyOwner {
        candidates.push(Candidate({
            name: _name,
            voteCount: 0
        }));
        emit CandidateAdded(_name, candidates.length - 1);
    }
    
    // vote
    function vote(uint256 _candidateIndex) public {
        require(!hasVoted[msg.sender], "You have already voted");
        require(_candidateIndex < candidates.length, "Invalid candidate index");
        
        hasVoted[msg.sender] = true;
        candidates[_candidateIndex].voteCount++;
        
        emit VoteCast(msg.sender, _candidateIndex);
    }
    
    // candidates total
    function getCandidatesCount() public view returns (uint256) {
        return candidates.length;
    }
    
    // candidate details
    function getCandidate(uint256 _candidateIndex) public view returns (string memory name, uint256 voteCount) {
        require(_candidateIndex < candidates.length, "Invalid candidate index");
        Candidate storage candidate = candidates[_candidateIndex];
        return (candidate.name, candidate.voteCount);
    }
    
    function getAllCandidates() public view returns (Candidate[] memory) {
        return candidates;
    }
    
    function hasAddressVoted(address _voter) public view returns (bool) {
        return hasVoted[_voter];
    }
    
    // voting results
    function getResults() public view returns (string[] memory names, uint256[] memory votes) {
        names = new string[](candidates.length);
        votes = new uint256[](candidates.length);
        
        for (uint256 i = 0; i < candidates.length; i++) {
            names[i] = candidates[i].name;
            votes[i] = candidates[i].voteCount;
        }
    }
}
