import { getCurrentCustomer } from "@/lib/customer-auth";
import { AccountClient } from "@/components/AccountClient";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const customer = await getCurrentCustomer();
  return <AccountClient initialCustomer={customer} />;
}
