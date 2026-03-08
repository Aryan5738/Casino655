export interface BankDetails {
  accountNumber: string;
  ifsc: string;
  name: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  balance: number;
  role: 'admin' | 'user';
  isBanned?: boolean;
  bankDetails?: BankDetails;
}

export interface DepositRequest {
  id: string;
  uid: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  utr: string;
  timestamp: any;
}

export interface WithdrawalRequest {
  id: string;
  uid: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  bankDetails: BankDetails;
  timestamp: any;
}

export interface AppSettings {
  upiId: string;
  qrCodeUrl: string;
}
