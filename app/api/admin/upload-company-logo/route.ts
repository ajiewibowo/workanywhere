import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-client'
import { isAdmin } from '@/lib/auth/isAdmin'

export const runtime = 'nodejs'

// Helper kecil buat validasi mime type logo
const ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml'
]

function getExtensionFromMime(mime: string): string {
  switch (mime) {
    case 'image/png':
      return 'png'
    case 'image/jpeg':
    case 'image/jpg':
      return 'jpg'
    case 'image/webp':
      return 'webp'
    case 'image/svg+xml':
      return 'svg'
    default:
      return 'bin'
  }
}

export async function POST(request: Request) {
  try {
    // Proteksi admin: cek apakah request ter-autentikasi sebagai admin
    if (!(await isAdmin())) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const formData = await request.formData()
    const slug = formData.get('slug')
    const file = formData.get('file')

    if (typeof slug !== 'string' || !slug.trim()) {
      return NextResponse.json(
        { error: 'Missing or invalid "slug"' },
        { status: 400 }
      )
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Missing logo file' },
        { status: 400 }
      )
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          error: `Invalid file type: ${file.type}. Allowed: ${ALLOWED_MIME_TYPES.join(
            ', '
          )}`
        },
        { status: 400 }
      )
    }

    if (file.size > 2 * 1024 * 1024) {
      // 2 MB limit
      return NextResponse.json(
        { error: 'File too large (max 2MB)' },
        { status: 400 }
      )
    }

    const supabaseAdmin = getSupabaseAdmin()

    // Cek apakah company dengan slug tsb ada di tabel companies
    const { data: existingCompany, error: checkError } = await supabaseAdmin
      .from('companies')
      .select('id, name, slug')
      .eq('slug', slug.trim())
      .maybeSingle()

    if (checkError) {
      console.error('Check company error:', checkError)
      return NextResponse.json(
        { error: 'Failed to check company existence' },
        { status: 500 }
      )
    }

    if (!existingCompany) {
      return NextResponse.json(
        { error: `Company with slug "${slug}" not found` },
        { status: 404 }
      )
    }

    // Convert File -> Buffer untuk upload ke Supabase Storage
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    const ext = getExtensionFromMime(file.type)
    const filePath = `company-logos/${slug}/logo.${ext}`

    // Upload ke bucket Supabase Storage
    const { error: uploadError } = await supabaseAdmin.storage
      .from('company-logos')
      .upload(filePath, buffer, {
        cacheControl: '3600',
        upsert: true,
        contentType: file.type
      })

    if (uploadError) {
      console.error('Upload error:', uploadError)
      return NextResponse.json(
        { error: 'Failed to upload logo to storage' },
        { status: 500 }
      )
    }

    // Ambil public URL
    const { data: publicUrlData } = supabaseAdmin.storage
      .from('company-logos')
      .getPublicUrl(filePath)

    const publicUrl = publicUrlData.publicUrl

    // Update hanya kolom logo_url di tabel companies
    const { data: companyUpdated, error: updateError } = await supabaseAdmin
      .from('companies')
      .update({
        logo_url: publicUrl
      })
      .eq('id', existingCompany.id)
      .select('id, name, slug, logo_url')
      .maybeSingle()

    if (updateError) {
      console.error('Update company error:', updateError)
      return NextResponse.json(
        { error: 'Failed to update company logo_url' },
        { status: 500 }
      )
    }

    if (!companyUpdated) {
      console.error('Company not found after update')
      return NextResponse.json(
        { error: 'Failed to update company: company not found after update' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      company: companyUpdated
    })
  } catch (err) {
    console.error('Unexpected error in upload-company-logo:', err)
    return NextResponse.json(
      { error: 'Unexpected error' },
      { status: 500 }
    )
  }
}

