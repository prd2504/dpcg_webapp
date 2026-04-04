# DPCG - Subscription Data Import Template

## Required Format for Subscription Data Import

### ✅ Correct Format (One row per transaction)

Please provide the data in **CSV or Excel format** with the following columns:

| Column Name | Description | Example | Required |
|-------------|-------------|---------|----------|
| `member_code` | Member code from your system | MFG01270 | ✅ Yes |
| `member_name` | Full name of member | FERRSUITE FARHAD ADAJANIA | ✅ Yes |
| `date` | Payment date | 31/10/2025 | ✅ Yes |
| `charge_code` | Charge/receipt code | G01270 | ✅ Yes |
| `description` | What the payment is for | DOD SUBSCRIPTION-GAMES MEMBER | ✅ Yes |
| `amount` | Base amount (without tax) | 412.50 | ✅ Yes |
| `tax` | Tax amount | 74.25 | ❌ Optional |
| `total` | Total amount paid | 486.75 | ✅ Yes |
| `quantity` | Quantity (if applicable) | 1 | ❌ Optional |
| `payment_method` | How they paid | Cash/Cheque/Online | ❌ Optional |

### Example of Correct Format:

```csv
member_code,member_name,date,charge_code,description,amount,tax,total,quantity,payment_method
MFG01270,FERRSUITE FARHAD ADAJANIA,31/10/2025,G01270,DOD SUBSCRIPTION-GAMES MEMBER,412.50,74.25,486.75,1,CR
MFG01300,MIKHAIL ARZAN TAMBOLY,31/10/2025,G01300,DOD SUBSCRIPTION-GAMES MEMBER,412.50,74.25,486.75,1,CR
MFG01320,YAZAAN BURGIS BULSARA,31/10/2025,G01320,DOD SUBSCRIPTION-GAMES MEMBER,412.50,74.25,486.75,1,CR
MFG01320,YAZAAN BURGIS BULSARA,31/10/2025,04001,Gymnasium Subscription-Games Member,1275.00,229.50,1504.50,1,CR
```

---

## ❌ Current Format Issues

Your current export has these problems:
1. **Multiple rows per member** - Member details spread across rows
2. **Merged cells** - Makes CSV conversion difficult
3. **Not tabular** - Report format instead of data format
4. **Subtotals** - Calculation rows mixed with data rows

---

## 📋 Instructions for Gym Staff

### Step 1: Open your accounting/membership software
The data should come from your source system (Tally/accounting software), not from the printed report.

### Step 2: Export Transaction Report
Look for an option like:
- "Export to Excel"
- "Export as CSV"
- "Transaction Export"
- "Data Export"

### Step 3: Ensure Format
Each row should be ONE transaction with ALL information:
- ✅ One member code per row
- ✅ One payment per row
- ✅ All columns filled
- ❌ No merged cells
- ❌ No subtotal rows
- ❌ No blank rows between members

---

## 🎯 Quick Test

Your file is correct if:
1. ✅ Row 1 has column headers
2. ✅ Row 2 onwards has data (no blank rows)
3. ✅ Each row is complete with all columns
4. ✅ You can sort by any column without breaking the data
5. ✅ Opening in Excel shows a simple table (no merged cells)

---

## 📧 Sample Email to Send

```
Dear Team,

For the new digital member portal, we need subscription data in a specific format 
for easy import. 

Please export the member subscription data with these columns in CSV/Excel:
- Member Code
- Member Name  
- Payment Date
- Charge Code
- Description
- Amount
- Tax
- Total

Each payment should be ONE row (not multiple rows per member).

Please avoid merged cells and subtotal rows.

See attached template for reference.

Thank you!
```

---

## 📥 Import Process (Once Received)

Once you receive the properly formatted file:
1. Save as CSV file
2. Upload to DPCG admin panel
3. System will validate and import
4. Review imported data
5. Confirm import

---

## Alternative: Manual Entry

If unable to export data properly, we can provide:
1. Web form for manual entry
2. Bulk upload with our custom parser (we handle the complexity)
3. Data entry service (we handle it for you)

