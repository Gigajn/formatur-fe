// election.interface.ts
export interface AdditionalInfo {
  [key: string]: any;
}

export interface Candidate {
  id?: string;
  name: string;
  identityNumber: string;
  vision?: string;
  mission?: string;
  additionalInfo?: AdditionalInfo;
  photoPath?: string;
  voters?: string[];
}

export interface Election {
  [x: string]: any;
  id?: string;
  name: string;
  description?: string;
  requiredVotes: number;
  accessCode: string;
  candidates: Candidate[];
  status: 'PENDING' | 'ONGOING' | 'COMPLETED';
  creator: string;
  voters: string[];
  startDate: Date;
  endDate: Date;
  isActive: boolean;
}
