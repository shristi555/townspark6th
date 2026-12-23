import { UrlCategoryStrip } from "@/components/filters/url-category-strip";
import { Skeleton } from "@/components/ui/skeleton";
import { searchCategories } from "@/lib/services/categories-service";

export async function IssueCategoryBar() {
	const { data: categories } = await searchCategories({ page: 1, limit: 100 });

	if (categories.length === 0) return null;

	const items = categories.map((category) => ({
		id: category.id,
		label: category.name,
		value: category.name,
	}));

	return <UrlCategoryStrip items={items} />;
}

export function IssueCategoryBarSkeleton() {
	return (
		<div className="flex items-center gap-2 overflow-hidden py-1">
			{Array.from({ length: 6 }, (_, i) => (
				<Skeleton
					key={i}
					className="h-8 w-20 shrink-0 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high"
				/>
			))}
		</div>
	);
}
