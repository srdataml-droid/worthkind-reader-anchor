import { Capacitor, registerPlugin } from '@capacitor/core';
import { createLibraryBackup, restoreLibraryBackup } from '../storage/library-backup';
import { decryptBackup, encryptBackup, isEncryptedBackup, MAX_ENCRYPTED_BACKUP_BYTES } from '../storage/encrypted-backup';

const localFiles = registerPlugin<{ saveBackup(options: { data: string; encrypted: boolean }): Promise<void> }>('LocalFiles');

export function askBackupPassword(mode: 'create' | 'restore'): Promise<string | null> {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.className = 'reader-dialog organizer-dialog';
    const heading = document.createElement('h2');
    heading.textContent = mode === 'create' ? 'Protect your library backup' : 'Unlock your library backup';
    const info = document.createElement('p');
    info.textContent = mode === 'create' ? 'Choose a unique password of at least 12 characters. Keep it somewhere safe. It cannot be recovered by Worthkind Reader. Encrypted backups are currently limited to 64 MiB.' : 'Enter the password used when this backup was created.';
    dialog.setAttribute('aria-label',heading.textContent);
    const form = document.createElement('form');form.className='organizer-form';
    function passwordField(labelText: string) {
      const label=document.createElement('label');label.textContent=labelText;
      const field=document.createElement('input');field.type='password';field.required=true;field.maxLength=1024;field.autocomplete=mode==='create'?'new-password':'current-password';field.minLength=mode==='create'?12:1;label.append(field);form.append(label);return field;
    }
    const password=passwordField('Password');
    const confirmation=mode==='create'?passwordField('Confirm password'):undefined;
    const error=document.createElement('p');error.setAttribute('role','alert');
    const submit=document.createElement('button');submit.type='submit';submit.className='button button-primary';submit.textContent=mode==='create'?'Create encrypted backup':'Unlock backup';
    const cancel=document.createElement('button');cancel.type='button';cancel.className='button button-secondary';cancel.textContent='Cancel';
    let result:string|null=null;
    form.onsubmit=event=>{event.preventDefault();if(confirmation&&confirmation.value!==password.value){error.textContent='Passwords do not match.';return;}result=password.value;dialog.close();};
    cancel.onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{password.value='';if(confirmation)confirmation.value='';dialog.remove();resolve(result);result=null;},{once:true});
    form.append(error,submit,cancel);dialog.append(heading,info,form);document.body.append(dialog);dialog.showModal();password.focus();
  });
}

export async function downloadBackup(password?: string): Promise<void> {
  const encrypted=password!==undefined;
  const zip=await createLibraryBackup(encrypted?MAX_ENCRYPTED_BACKUP_BYTES:undefined);
  const blob=encrypted?await encryptBackup(zip,password!):zip;
  const name=encrypted?'worthkind-reader-backup.wkbackup':'worthkind-reader-backup.zip';
  if (Capacitor.getPlatform() === 'android') {
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.onerror = () => reject(new Error('Could not prepare the library backup.'));
      reader.readAsDataURL(blob);
    });
    await localFiles.saveBackup({ data, encrypted });
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function prepareBackupForRestore(file: File): Promise<Blob | null> {
  if (await isEncryptedBackup(file)) {
    const password = await askBackupPassword('restore');
    if (password === null) return null;
    return decryptBackup(file,password);
  }
  if (file.name.toLowerCase().endsWith('.wkbackup')) throw new Error('Invalid or unsupported encrypted backup.');
  return file;
}

export async function restoreBackup(file: Blob): Promise<number> {
  return restoreLibraryBackup(file);
}
