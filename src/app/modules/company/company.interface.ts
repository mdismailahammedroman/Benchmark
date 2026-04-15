export interface ICompany {
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  companyWebsite?: string;
  companyAddress?: string;
  logo?: string;
  createdAt?: Date;
  updatedAt?: Date;
}