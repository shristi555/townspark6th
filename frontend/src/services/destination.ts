import { getEden } from "@api/client";

async function create(data: DestinationInsert) {
	const eden = await getEden();
	const result = await eden.destination.post(data);

	return result;
}

async function search(searchFilters: DestinationSearchFilter) {
	const eden = await getEden();

	const result = await eden.destination.get({
		query: searchFilters,
	});

	return result;
}

async function getDetails(id: string) {
	const eden = await getEden();
	const result = await eden
		.destination({
			id,
		})
		.get();

	return result;
}

async function update(id: string, data: DestinationUpdate) {
	const eden = await getEden();
	const result = await eden
		.destination({
			id,
		})
		.patch(data);

	return result;
}

async function toggleLike(id: string) {
	const eden = await getEden();
	return await eden.destination
		.like({
			id,
		})
		.patch();
}

async function deleteDestination(id: string) {
	const eden = await getEden();
	const result = await eden
		.destination({
			id,
		})
		.delete();
	return result;
}

async function adminDelete(id: string, data: AdminDeleteRequest) {
	const eden = await getEden();
	const result = await eden.destination["admin-delete"]({ id }).delete(data);
	return result;
}

async function selfSelect() {
	const eden = await getEden();
	const result = await eden.destination.self.get();
	return result;
}
