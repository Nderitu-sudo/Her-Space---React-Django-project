
import AdminResource from "./AdminResource.jsx";

export default function AdminPayments() {
  return (
    <AdminResource
      title="Payments"
      description="Monitor M-Pesa transactions and payment results."
      endpoint="/admin/payments/"
      columns={[
        { key: "id", label: "Payment ID" },
        { key: "username", label: "Member" },
        { key: "phone_number", label: "Phone number" },
        { key: "amount", label: "Amount" },
        { key: "mpesa_receipt_number", label: "M-Pesa receipt" },
        { key: "status", label: "Payment status" },
        { key: "created_at", label: "Date" },
      ]}
    />
  );
}
