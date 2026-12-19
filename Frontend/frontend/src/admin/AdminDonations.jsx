
import AdminResource from "./AdminResource.jsx";

export default function AdminDonations() {
  return (
    <AdminResource
      title="Donations"
      description="Track contributions to Her Space campaigns."
      endpoint="/admin/donations/"
      columns={[
        { key: "id", label: "Donation ID" },
        { key: "username", label: "Donor" },
        { key: "amount", label: "Amount" },
        { key: "is_anonymous", label: "Anonymous" },
        { key: "status", label: "Status" },
        { key: "created_at", label: "Date" },
      ]}
    />
  );
}
