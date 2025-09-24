import * as XLSX from 'xlsx';

export interface CustomerRecord {
  name: string;
  phoneNumber: string;
}

export class ExcelReader {
  static async readCustomers(filePath: string): Promise<CustomerRecord[]> {
    try {
      const workbook = XLSX.readFile(filePath);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(worksheet) as CustomerRecord[];

      // Validate data structure
      const validCustomers = data.filter(customer =>
        customer.name && customer.phoneNumber
      );

      console.log(`Loaded ${validCustomers.length} valid customer records from Excel`);

      return validCustomers;
    } catch (error) {
      console.error('Error reading Excel file:', error);
      throw error;
    }
  }
}