import { Hash } from '@adonisjs/hash'
import { Scrypt } from '@adonisjs/hash/drivers/scrypt'

const passwordHasher = new Hash(new Scrypt({}))

export const hashPassword = (password: string) => passwordHasher.make(password)
export const verifyPassword = (hashedPassword: string, password: string) => passwordHasher.verify(hashedPassword, password)
