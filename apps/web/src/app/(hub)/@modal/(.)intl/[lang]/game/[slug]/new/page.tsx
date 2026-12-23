import { CreateTableView } from "@/components/create-table-view"
import { localeOfParams } from "@/lib/i18n/params"

export default async function TranslatedNewTableOver({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  return <CreateTableView slug={(await params).slug} locale={await localeOfParams(params)} />
}
