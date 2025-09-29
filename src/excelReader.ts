import * as XLSX from 'xlsx';

export interface CustomerRecord {
  // Required fields
  name: string;
  phoneNumber: string;

  // Optional metadata fields
  customer_type?: string;        // premium, standard, new
  purchase_history?: string;     // comma-separated categories
  preferences?: string;          // contact method, language
  last_contact_date?: string;    // ISO date string
  account_status?: string;       // active, inactive, suspended
  special_notes?: string;        // any special instructions
  language?: string;             // en-US, es-ES, etc.
  timezone?: string;             // EST, PST, etc.

  // Car details
  custom_car_make?: string;      // Toyota, Honda, etc.
  custom_car_model?: string;     // Corolla, Civic, etc.
  custom_car_last_milleage?: number;        // Last recorded mileage
  customer_car_expected_milleage?: number;  // Expected current mileage

  // Additional custom fields (any extra columns from Excel)
  [key: string]: string | number | undefined;
}

export class ExcelReader {
  static async readCustomers(filePath: string): Promise<CustomerRecord[]> {
    try {
      const workbook = XLSX.readFile(filePath);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(worksheet) as CustomerRecord[];

      // Log available columns
      const availableColumns = Object.keys(data[0] || {});
      console.log(`📊 Available Excel columns: ${availableColumns.join(', ')}`);

      // Validate and process data
      const validCustomers = data.filter(customer =>
        customer.name && customer.phoneNumber
      ).map(customer => this.processCustomerMetadata(customer));

      console.log(`✅ Loaded ${validCustomers.length} valid customer records from Excel`);

      // Log metadata summary
      const metadataFields = this.getMetadataFieldsSummary(validCustomers);
      if (metadataFields.length > 0) {
        console.log(`📋 Metadata fields found: ${metadataFields.join(', ')}`);
      }

      return validCustomers;
    } catch (error) {
      console.error('Error reading Excel file:', error);
      throw error;
    }
  }

  private static processCustomerMetadata(customer: CustomerRecord): CustomerRecord {
    // Clean and normalize metadata fields
    const processed = { ...customer };

    // Normalize common field variations
    if (!processed.customer_type && (customer as any).customerType) {
      processed.customer_type = (customer as any).customerType;
    }
    if (!processed.purchase_history && (customer as any).purchaseHistory) {
      processed.purchase_history = (customer as any).purchaseHistory;
    }
    if (!processed.last_contact_date && (customer as any).lastContactDate) {
      processed.last_contact_date = (customer as any).lastContactDate;
    }
    if (!processed.account_status && (customer as any).accountStatus) {
      processed.account_status = (customer as any).accountStatus;
    }
    if (!processed.special_notes && (customer as any).specialNotes) {
      processed.special_notes = (customer as any).specialNotes;
    }

    // Normalize car field variations
    if (!processed.custom_car_make && (customer as any).carMake) {
      processed.custom_car_make = (customer as any).carMake;
    }
    if (!processed.custom_car_model && (customer as any).carModel) {
      processed.custom_car_model = (customer as any).carModel;
    }
    if (!processed.custom_car_last_milleage && (customer as any).lastMileage) {
      processed.custom_car_last_milleage = (customer as any).lastMileage;
    }
    if (!processed.customer_car_expected_milleage && (customer as any).expectedMileage) {
      processed.customer_car_expected_milleage = (customer as any).expectedMileage;
    }

    // Convert mileage to numbers if they're strings
    if (processed.custom_car_last_milleage && typeof processed.custom_car_last_milleage === 'string') {
      processed.custom_car_last_milleage = parseInt(processed.custom_car_last_milleage, 10);
    }
    if (processed.customer_car_expected_milleage && typeof processed.customer_car_expected_milleage === 'string') {
      processed.customer_car_expected_milleage = parseInt(processed.customer_car_expected_milleage, 10);
    }

    // Set defaults for missing optional fields
    processed.customer_type = processed.customer_type || 'standard';
    processed.account_status = processed.account_status || 'active';
    processed.language = processed.language || 'en-US';

    return processed;
  }

  private static getMetadataFieldsSummary(customers: CustomerRecord[]): string[] {
    const metadataFields = new Set<string>();

    customers.forEach(customer => {
      Object.keys(customer).forEach(key => {
        if (key !== 'name' && key !== 'phoneNumber' && customer[key]) {
          metadataFields.add(key);
        }
      });
    });

    return Array.from(metadataFields);
  }
}