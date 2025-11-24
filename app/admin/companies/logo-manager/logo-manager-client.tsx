'use client'

import React, { useState } from 'react'

type CompanyResponse = {
  id: string
  name: string
  slug: string
  logo_url: string | null
}

export function LogoManagerClient() {
  const [slug, setSlug] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [currentCompany, setCurrentCompany] = useState<CompanyResponse | null>(
    null
  )
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] ?? null
    setFile(selectedFile)
    setError(null)
    setMessage(null)

    if (selectedFile) {
      const url = URL.createObjectURL(selectedFile)
      setPreviewUrl(url)
    } else {
      setPreviewUrl(null)
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setMessage(null)

    if (!slug.trim()) {
      setError('Slug tidak boleh kosong')
      return
    }

    if (!file) {
      setError('Pilih file logo terlebih dahulu')
      return
    }

    try {
      setIsUploading(true)

      const formData = new FormData()
      formData.append('slug', slug.trim())
      formData.append('file', file)

      const res = await fetch('/api/admin/upload-company-logo', {
        method: 'POST',
        body: formData
      })

      const data = await res.json()

      if (!res.ok) {
        // Tampilkan pesan error yang lebih jelas untuk unauthorized
        if (res.status === 401) {
          setError(data?.error || 'Unauthorized - please login to admin')
        } else {
          setError(data?.error || 'Gagal upload logo')
        }
        return
      }

      const company: CompanyResponse | undefined = data.company
      if (company) {
        setCurrentCompany(company)
        setMessage(`Berhasil update logo untuk ${company.name}`)
        if (company.logo_url) {
          setPreviewUrl(company.logo_url)
        }
      } else {
        setMessage('Logo berhasil diupload tapi data company tidak ditemukan di response')
      }
    } catch (err) {
      console.error(err)
      setError('Terjadi error saat upload logo')
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100">
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
        <div>
          <h1 className="text-2xl font-semibold">Company Logo Manager</h1>
          <p className="mt-1 text-sm text-slate-400">
            Tool internal buat update logo company secara manual.
            Masukkan <span className="font-mono text-slate-200">slug</span> company,
            lalu upload logo baru. Logo akan diupload ke Supabase Storage dan
            kolom <span className="font-mono text-slate-200">logo_url</span> di tabel{' '}
            <span className="font-mono text-slate-200">companies</span> otomatis di-update.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-800 bg-slate-950/40 p-5"
        >
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-200">
              Company slug
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="contoh: truelogic-software"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
            />
            <p className="text-xs text-slate-500">
              Slug bisa lo copy dari URL company di WA.pro, misal:
              <span className="ml-1 font-mono text-slate-300">
                /companies/truelogic-software
              </span>
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-200">
              Logo file
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
              onChange={handleFileChange}
              className="block w-full text-sm text-slate-200 file:mr-4 file:rounded-lg file:border-0 file:bg-sky-600 file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-sky-500"
            />
            <p className="text-xs text-slate-500">
              Rekomendasi: PNG / SVG, max 2MB, ukuran kira-kira 128×128px.
            </p>
          </div>

          {(previewUrl || currentCompany?.logo_url) && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-200">Preview</p>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-slate-700 bg-slate-900">
                  {previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrl}
                      alt="Logo preview"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-slate-500">No preview</span>
                  )}
                </div>
                {currentCompany && (
                  <div className="text-xs text-slate-400">
                    <div className="text-sm font-semibold text-slate-100">
                      {currentCompany.name}
                    </div>
                    <div className="font-mono text-[11px] text-slate-400">
                      slug: {currentCompany.slug}
                    </div>
                    {currentCompany.logo_url && (
                      <div className="mt-1 break-all text-[11px]">
                        logo_url:
                        <br />
                        <span className="font-mono text-slate-300">
                          {currentCompany.logo_url}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {error}
            </div>
          )}

          {message && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
              {message}
            </div>
          )}

          <div className="flex items-center justify-between">
            <button
              type="submit"
              disabled={isUploading}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isUploading ? 'Uploading…' : 'Upload & Save'}
            </button>
            <p className="text-xs text-slate-500">
              NOTE: pastikan route ini cuma bisa diakses admin (tambahkan guard
              sesuai sistem auth lo).
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}

