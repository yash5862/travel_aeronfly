import { mkdir } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import app from '@adonisjs/core/services/app'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import type User from '#models/user'

export async function updateUserProfilePicture(user: User, file: MultipartFile) {
  const directory = app.publicPath('uploads/profile-pictures')
  await mkdir(directory, { recursive: true })

  const ext = file.extname ?? 'jpg'
  const fileName = `${user.id}-${randomBytes(8).toString('hex')}.${ext}`
  await file.move(directory, { name: fileName, overwrite: true })

  user.profilePicture = `/uploads/profile-pictures/${fileName}`
  await user.save()
}
