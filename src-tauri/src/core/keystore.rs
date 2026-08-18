use anyhow::Result;
use keyring::Entry;

const SERVICE: &str = "athena";
const DB_KEY_ACCOUNT: &str = "db_encryption_key";

pub fn get_or_create_db_key() -> Result<String> {
    let entry = Entry::new(SERVICE, DB_KEY_ACCOUNT)?;
    match entry.get_password() {
        Ok(key) => Ok(key),
        Err(_) => {
            let key = generate_key();
            entry.set_password(&key)?;
            Ok(key)
        }
    }
}

pub fn get_hf_token() -> Option<String> {
    Entry::new(SERVICE, "hf_token").ok()?.get_password().ok()
}

pub fn set_hf_token(token: &str) -> Result<()> {
    let entry = Entry::new(SERVICE, "hf_token")?;
    entry.set_password(token)?;
    Ok(())
}

pub fn delete_hf_token() -> Result<()> {
    let entry = Entry::new(SERVICE, "hf_token")?;
    entry.delete_credential()?;
    Ok(())
}

fn generate_key() -> String {
    use sha2::{Digest, Sha256};
    let unique = format!("{:?}{}", std::time::SystemTime::now(), uuid::Uuid::new_v4());
    let hash = Sha256::digest(unique.as_bytes());
    hex::encode(hash)
}
