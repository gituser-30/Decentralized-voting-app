import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, CONTRACT_ABI } from '../constants/contract';
import type { Election, Candidate } from '../types';

const LOCAL_RPC = 'http://127.0.0.1:8545';

function getReadProvider(): ethers.JsonRpcProvider {
  return new ethers.JsonRpcProvider(LOCAL_RPC);
}

function getReadContract(): ethers.Contract {
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, getReadProvider());
}

function getWriteContract(signer: ethers.Signer): ethers.Contract {
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
}

function getElectionStatus(startTime: number, endTime: number): Election['status'] {
  const now = Math.floor(Date.now() / 1000);
  if (now < startTime) return 'upcoming';
  if (now <= endTime) return 'active';
  return 'completed';
}

export async function fetchOwner(): Promise<string> {
  const contract = getReadContract();
  return await contract.owner();
}

export async function fetchElectionCount(): Promise<number> {
  const contract = getReadContract();
  try {
    const count = await contract.electionCount();
    return Number(count);
  } catch (err: unknown) {
    const e = err as { code?: string; value?: string };
    if (e?.code === 'BAD_DATA' && e?.value === '0x') {
      throw new Error(
        `No contract deployed at ${CONTRACT_ADDRESS} on http://127.0.0.1:8545. Deploy Voting.sol to your running Hardhat node first.`
      );
    }
    throw err;
  }
}

export async function fetchElection(id: number): Promise<Election> {
  const contract = getReadContract();
  const [title, startTime, endTime, exists] = await contract.getElectionDetails(id);
  const st = Number(startTime);
  const et = Number(endTime);
  return {
    id,
    title,
    startTime: st,
    endTime: et,
    exists,
    status: getElectionStatus(st, et),
  };
}

export async function fetchAllElections(): Promise<Election[]> {
  const count = await fetchElectionCount();
  if (count === 0) return [];
  const promises = Array.from({ length: count }, (_, i) => fetchElection(i + 1));
  return Promise.all(promises);
}

export async function fetchCandidates(electionId: number): Promise<Candidate[]> {
  const contract = getReadContract();
  const count = Number(await contract.getCandidateCount(electionId));
  if (count === 0) return [];
  const promises = Array.from({ length: count }, async (_, i) => {
    const [id, name, voteCount] = await contract.getCandidate(electionId, i + 1);
    return { id: Number(id), name, voteCount: Number(voteCount) };
  });
  return Promise.all(promises);
}

export async function fetchIsApprovedVoter(electionId: number, voter: string): Promise<boolean> {
  const contract = getReadContract();
  return await contract.isApprovedVoter(electionId, voter);
}

export async function fetchHasVoterVoted(electionId: number, voter: string): Promise<boolean> {
  const contract = getReadContract();
  return await contract.hasVoterVoted(electionId, voter);
}

export async function fetchWinner(electionId: number): Promise<Candidate> {
  const contract = getReadContract();
  const [id, name, voteCount] = await contract.getWinner(electionId);
  return { id: Number(id), name, voteCount: Number(voteCount) };
}

// Write functions
export async function txCreateElection(
  signer: ethers.Signer,
  title: string,
  startTime: number,
  endTime: number,
): Promise<ethers.TransactionResponse> {
  const contract = getWriteContract(signer);
  return await contract.createElection(title, startTime, endTime);
}

export async function txAddCandidate(
  signer: ethers.Signer,
  electionId: number,
  name: string,
): Promise<ethers.TransactionResponse> {
  const contract = getWriteContract(signer);
  return await contract.addCandidate(electionId, name);
}

export async function txApproveVoter(
  signer: ethers.Signer,
  electionId: number,
  voter: string,
): Promise<ethers.TransactionResponse> {
  const contract = getWriteContract(signer);
  return await contract.approveVoter(electionId, voter);
}

export async function txVote(
  signer: ethers.Signer,
  electionId: number,
  candidateId: number,
): Promise<ethers.TransactionResponse> {
  const contract = getWriteContract(signer);
  return await contract.vote(electionId, candidateId);
}

export { getElectionStatus };
