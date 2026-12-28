import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { CreateCategoryForm } from "@/components/admin/create-category-form";

export const metadata: Metadata = {
	title: "Create Category — Townspark Admin",
	description: "Add a new civic issue category to the platform.",
};

export default function AdminCreateCategoryPage() {
	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				backHref="/admin/categories"
				backLabel="Back to Categories"
				title="Create Category"
				description="Add a new civic issue category so citizens can classify reports accurately."
			/>

			<section className="max-w-xl rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
				<CreateCategoryForm />
			</section>
		</div>
	);
}
