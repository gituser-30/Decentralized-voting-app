
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract Voting {

    address public owner;

    uint256 public electionCount;

    struct Candidate {
        uint256 id;
        string name;
        uint256 voteCount;
    }

    struct Election {
        uint256 id;
        string title;
        uint256 startTime;
        uint256 endTime;
        bool exists;
        mapping(uint256 => Candidate) candidates;
        uint256 candidateCount;
        mapping(address => bool) approvedVoters;
        mapping(address => bool) hasVoted;
    }

    mapping(uint256 => Election) private elections;

    event ElectionCreated(
        uint256 indexed electionId,
        string title
    );

    event VoterApproved(
        uint256 indexed electionId,
        address indexed voter
    );

    event CandidateAdded(
        uint256 indexed electionId,
        uint256 candidateId,
        string name
    );

    event VoteCast(
        uint256 indexed electionId,
        address indexed voter,
        uint256 candidateId
    );

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Only admin allowed");
        _;
    }

    function createElection(
        string memory _title,
        uint256 _startTime,
        uint256 _endTime
    ) public onlyOwner {

        require(bytes(_title).length > 0, "Title required");
        require(_endTime > _startTime, "Invalid time");

        electionCount++;

        Election storage election = elections[electionCount];

        election.id = electionCount;
        election.title = _title;
        election.startTime = _startTime;
        election.endTime = _endTime;
        election.exists = true;

        emit ElectionCreated(electionCount, _title);
    }

    function addCandidate(
        uint256 _electionId,
        string memory _name
    ) public onlyOwner {

        Election storage election = elections[_electionId];

        require(election.exists, "Election not found");
        require(block.timestamp < election.startTime, "Election already started");
        require(bytes(_name).length > 0, "Name required");

        election.candidateCount++;

        election.candidates[election.candidateCount] = Candidate(
            election.candidateCount,
            _name,
            0
        );

        emit CandidateAdded(
            _electionId,
            election.candidateCount,
            _name
        );
    }

    function approveVoter(
        uint256 _electionId,
        address _voter
    ) public onlyOwner {

        Election storage election = elections[_electionId];

        require(election.exists, "Election not found");
        require(block.timestamp < election.startTime, "Election already started");
        require(_voter != address(0), "Invalid voter");

        election.approvedVoters[_voter] = true;

        emit VoterApproved(_electionId, _voter);
    }

    function vote(
        uint256 _electionId,
        uint256 _candidateId
    ) public {

        Election storage election = elections[_electionId];

        require(election.exists, "Election not found");
        require(
            block.timestamp >= election.startTime,
            "Election not started"
        );
        require(
            block.timestamp <= election.endTime,
            "Election ended"
        );
        require(
            election.approvedVoters[msg.sender],
            "Not an approved voter"
        );
        require(
            !election.hasVoted[msg.sender],
            "Already voted"
        );
        require(
            _candidateId > 0 &&
            _candidateId <= election.candidateCount,
            "Invalid candidate"
        );

        election.hasVoted[msg.sender] = true;

        election.candidates[_candidateId].voteCount++;

        emit VoteCast(
            _electionId,
            msg.sender,
            _candidateId
        );
    }

    function getElectionDetails(
        uint256 _electionId
    ) public view returns (
        string memory,
        uint256,
        uint256,
        bool
    ) {

        Election storage election = elections[_electionId];

        require(election.exists, "Election not found");

        return (
            election.title,
            election.startTime,
            election.endTime,
            election.exists
        );
    }

    function getCandidate(
        uint256 _electionId,
        uint256 _candidateId
    ) public view returns (
        uint256,
        string memory,
        uint256
    ) {

        Election storage election = elections[_electionId];

        require(election.exists, "Election not found");
        require(
            _candidateId > 0 &&
            _candidateId <= election.candidateCount,
            "Invalid candidate"
        );

        Candidate storage candidate =
            election.candidates[_candidateId];

        return (
            candidate.id,
            candidate.name,
            candidate.voteCount
        );
    }

    function getCandidateCount(
        uint256 _electionId
    ) public view returns (uint256) {

        require(elections[_electionId].exists, "Election not found");

        return elections[_electionId].candidateCount;
    }

    function hasVoterVoted(
        uint256 _electionId,
        address _voter
    ) public view returns (bool) {

        return elections[_electionId].hasVoted[_voter];
    }

    function isApprovedVoter(
        uint256 _electionId,
        address _voter
    ) public view returns (bool) {

        return elections[_electionId].approvedVoters[_voter];
    }

    function getWinner(
        uint256 _electionId
    ) public view returns (
        uint256,
        string memory,
        uint256
    ) {

        Election storage election = elections[_electionId];

        require(election.exists, "Election not found");
        require(
            block.timestamp > election.endTime,
            "Election is still running"
        );
        require(election.candidateCount > 0, "No candidates");

        uint256 winnerId = 1;

        for (uint256 i = 2; i <= election.candidateCount; i++) {
            if (
                election.candidates[i].voteCount >
                election.candidates[winnerId].voteCount
            ) {
                winnerId = i;
            }
        }

        Candidate storage winner = election.candidates[winnerId];

        return (
            winner.id,
            winner.name,
            winner.voteCount
        );
    }
}
