import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

// ... à l'intérieur de ton composant DateRangePicker ...

const supabase = createClientComponentClient();

const handleRequestSubmit = async () => {
  setLoading(true);
  try {
    // 1. Récupérer l'ID de l'utilisateur connecté
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    let documentPath = null;

    // 2. Si un fichier est requis et présent, on l'upload
    if (selectedType.attachment && file) {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('medical-certificates')
        .upload(filePath, file);

      if (uploadError) throw uploadError;
      documentPath = filePath;
    }

    // 3. Insertion de la demande dans la table leave_requests
    const { error: insertError } = await supabase
      .from('leave_requests')
      .insert({
        profile_id: user.id,
        leave_type_id: selectedType.id,
        start_date: startDate.toISOString().split('T')[0],
        start_half: startHalf,
        end_date: endDate.toISOString().split('T')[0],
        end_half: endHalf,
        subject: subject,
        document_path: documentPath,
        status: 'pending' // Par défaut
      });

    if (insertError) throw insertError;

    alert("Demande envoyée avec succès !");
    // Optionnel : réinitialiser le formulaire ici
  } catch (error) {
    console.error("Error submitting request:", error.message);
    alert("Erreur lors de l'envoi : " + error.message);
  } finally {
    setLoading(false);
  }
};