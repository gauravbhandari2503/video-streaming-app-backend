import pool from "../config/db";

export interface User {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  avatar_url?: string;
  bio?: string;
  created_at: Date;
}

export const createUser = async (
  username: string,
  email: string,
  passwordHash: string,
): Promise<User> => {
  const query = `
    INSERT INTO users (username, email, password_hash)
    VALUES ($1, $2, $3)
    RETURNING *;
  `;
  const values = [username, email, passwordHash];
  const result = await pool.query(query, values);
  return result.rows[0];
};

export const findUserByEmail = async (email: string): Promise<User | null> => {
  const query = "SELECT * FROM users WHERE email = $1";
  const result = await pool.query(query, [email]);
  return result.rows[0] || null;
};

export const saveResetToken = async (
  email: string,
  token: string,
  expires: Date,
): Promise<void> => {
  const query = `
    UPDATE users
    SET reset_token = $1, reset_token_expires = $2
    WHERE email = $3
  `;
  await pool.query(query, [token, expires, email]);
};

export const findUserByResetToken = async (
  token: string,
): Promise<User | null> => {
  const query = `
    SELECT * FROM users
    WHERE reset_token = $1 AND reset_token_expires > NOW()
  `;
  const result = await pool.query(query, [token]);
  return result.rows[0] || null;
};

export const updateUserPassword = async (
  id: string,
  passwordHash: string,
): Promise<void> => {
  const query = `
    UPDATE users
    SET password_hash = $1, reset_token = NULL, reset_token_expires = NULL
    WHERE id = $2
  `;
  await pool.query(query, [passwordHash, id]);
};
