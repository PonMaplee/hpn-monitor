import { buatCsvHarga, type BarisEksporHarga } from '../lib/ekspor-csv'

export default function TombolEksporCsv({ baris, namaFile }: {
  baris: readonly BarisEksporHarga[]
  namaFile: string
}) {
  function ekspor() {
    const file = new Blob([buatCsvHarga(baris)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(file)
    const tautan = document.createElement('a')
    tautan.href = url
    tautan.download = namaFile
    document.body.append(tautan)
    try {
      tautan.click()
    } finally {
      tautan.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 0)
    }
  }

  return (
    <button
      type="button"
      className="min-h-11 cursor-pointer rounded-md border border-garis-tegas bg-permukaan px-4 text-sm font-semibold text-tinta enabled:hover:underline enabled:active:border-nila enabled:active:bg-nila enabled:active:text-permukaan enabled:active:underline enabled:active:decoration-double disabled:cursor-not-allowed disabled:border-dashed disabled:bg-kertas disabled:text-tinta-redup"
      disabled={baris.length === 0}
      onClick={ekspor}
    >
      Ekspor CSV
    </button>
  )
}
