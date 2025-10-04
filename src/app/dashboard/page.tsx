import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import InvoiceDashboard from "@/components/InvoiceDashboard";

export const metadata = {
  title: "Create Invoice",
  description: "Create your own Invoice",
};

export default async function DashboardPage() {
  const { getUser } = getKindeServerSession();
  const user = await getUser();

  if (!user || !user.id || !user.email) {
    redirect("/sign-in");
  }

  return (
    <main className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="mt-8 bg-white dark:bg-gray-800/80 rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-200 dark:border-gray-700 backdrop-blur-sm transition-all hover:shadow-xl">
        <InvoiceDashboard />
      </div>
    </main>
  );
}
