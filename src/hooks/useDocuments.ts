import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import type { CarDocument } from '../types';

export function useDocuments(carId: string) {
  const [documents, setDocuments] = useState<CarDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDocuments = useCallback(async () => {
    if (!carId) {
      setDocuments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: err } = await supabase
      .from('documents')
      .select('*')
      .eq('car_id', carId)
      .order('created_at', { ascending: false });

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    setDocuments((data || []) as CarDocument[]);
    setLoading(false);
  }, [carId]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  return { documents, loading, error, refetch: fetchDocuments };
}

export function useCreateDocument() {
  const { user } = useAuth();

  return async (
    docData: Partial<CarDocument>,
    file?: File
  ): Promise<CarDocument> => {
    if (!user) throw new Error('Uživatel není přihlášen');

    let filePath: string | null = null;

    if (file) {
      const fileExt = file.name.split('.').pop();
      const fileName = `${crypto.randomUUID()}.${fileExt}`;
      const storagePath = `${docData.car_id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('car-files')
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw new Error(`Chyba při nahrávání souboru: ${uploadError.message}`);

      filePath = storagePath;
    }

    const { data, error } = await supabase
      .from('documents')
      .insert({
        ...docData,
        file_path: filePath || docData.file_path || null,
        uploaded_by: user.id,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as CarDocument;
  };
}

export function useUpdateDocument() {
  return async (
    docId: string,
    docData: Partial<CarDocument>,
    file?: File
  ): Promise<CarDocument> => {
    let filePath = docData.file_path;

    if (file) {
      const fileExt = file.name.split('.').pop();
      const fileName = `${crypto.randomUUID()}.${fileExt}`;
      const storagePath = `${docData.car_id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('car-files')
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw new Error(`Chyba při nahrávání souboru: ${uploadError.message}`);

      filePath = storagePath;
    }

    const { data, error } = await supabase
      .from('documents')
      .update({ ...docData, file_path: filePath })
      .eq('id', docId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as CarDocument;
  };
}

export function useDeleteDocument() {
  return async (docId: string, filePath?: string | null): Promise<void> => {
    // Delete file from storage if exists
    if (filePath) {
      await supabase.storage.from('car-files').remove([filePath]);
    }

    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('id', docId);

    if (error) throw new Error(error.message);
  };
}
