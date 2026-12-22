import { CreateTableView } from "@/components/create-table-view"

export default async function NewTableOver({ params }: { params: Promise<{ slug: string }> }) {
  return <CreateTableView slug={(await params).slug} />
}
