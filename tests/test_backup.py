import os
import pytest
from cryptography.exceptions import InvalidTag
from uqual.accounts import Accounts
from uqual.backup import create, restore, read_key


def test_encrypted_online_backup_restores_auth_and_private_content(tmp_path):
    vault = Accounts(tmp_path / "vault")
    vault.password_hash = lambda password, salt: password.encode()
    user = vault.register("Private name", "private@example.test", "long-test-password", "test")["user"]["id"]
    saved = vault.save(
        user, "private.csv", b"PRIVATE-TRANSACTIONS", {"statement_period": {"end": "2026-11-01"}}
    )
    key = os.urandom(32)
    output = create(vault.path.parent, tmp_path / "backup.enc", key)
    assert output.stat().st_mode & 0o777 == 0o600
    assert b"PRIVATE-TRANSACTIONS" not in output.read_bytes()
    assert vault.key not in output.read_bytes()
    location = restore(output, tmp_path / "restored", key)
    recovered = Accounts(location)
    assert recovered.document(user, saved["id"]) == b"PRIVATE-TRANSACTIONS"
    assert recovered.key == vault.key
    with pytest.raises(ValueError):
        restore(output, location, key)
    with pytest.raises(FileExistsError):
        create(vault.path.parent, output, key)


def test_backup_authentication_failure_leaves_no_restored_vault(tmp_path):
    vault = Accounts(tmp_path / "vault")
    key = os.urandom(32)
    output = create(vault.path.parent, tmp_path / "backup.enc", key)
    with pytest.raises(InvalidTag):
        restore(output, tmp_path / "wrong-key", os.urandom(32))
    assert not (tmp_path / "wrong-key").exists()
    data = bytearray(output.read_bytes())
    data[-30] ^= 1
    output.write_bytes(data)
    with pytest.raises(InvalidTag):
        restore(output, tmp_path / "tampered", key)
    assert not (tmp_path / "tampered").exists()


def test_backup_key_permissions(tmp_path):
    key = tmp_path / "key"
    key.write_bytes(os.urandom(32))
    key.chmod(0o644)
    with pytest.raises(ValueError):
        read_key(key)
    key.chmod(0o600)
    assert len(read_key(key)) == 32
