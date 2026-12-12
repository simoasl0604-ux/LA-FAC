     import React, { useRef, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView, Platform, Pressable, SafeAreaView,
  StatusBar, StyleSheet, Text, TextInput, View,
} from 'react-native';

type Categorie = 'Cours' | 'Transport' | 'Vie';
type Depense = {
  id: number;
  libelle: string;
  montant: number;
  categorie: Categorie;
  validee: boolean;
};
type Filtre = 'Toutes' | 'En attente';

const BUDGET = 200;
const categories: Categorie[] = ['Cours', 'Transport', 'Vie'];
const depensesInitiales: Depense[] = [
  { id: 1, libelle: 'Cahier', montant: 35, categorie: 'Cours', validee: true },
  { id: 2, libelle: 'Transport', montant: 20, categorie: 'Transport', validee: false },
  { id: 3, libelle: 'Livre', montant: 120, categorie: 'Cours', validee: true },
  { id: 4, libelle: 'Café', montant: 15, categorie: 'Vie', validee: false },
];

function argent(n: number) {
  return `${Number(n.toFixed(2))} MAD`;
}

export default function App() {
  const [depenses, setDepenses] = useState<Depense[]>(depensesInitiales);
  const [libelle, setLibelle] = useState('');
  const [montant, setMontant] = useState('');
  const [categorie, setCategorie] = useState<Categorie>('Cours');
  const [erreur, setErreur] = useState('');
  const [idEdition, setIdEdition] = useState<number | null>(null);
  const [filtre, setFiltre] = useState<Filtre>('Toutes');
  const prochainId = useRef(Math.max(...depensesInitiales.map(d => d.id)) + 1);

  // Statistiques générales, indépendantes du filtre.
  const totalCentimes = depenses.reduce((s, d) => s + Math.round(d.montant * 100), 0);
  const valideCentimes = depenses.reduce(
    (s, d) => s + (d.validee ? Math.round(d.montant * 100) : 0), 0
  );
  const total = totalCentimes / 100;
  const totalValide = valideCentimes / 100;
  const totalAttente = (totalCentimes - valideCentimes) / 100;
  const reste = (BUDGET * 100 - totalCentimes) / 100;
  const visibles = filtre === 'Toutes'
    ? depenses : depenses.filter(d => !d.validee);

  function reinitialiser() {
    setLibelle('');
    setMontant('');
    setCategorie('Cours');
    setErreur('');
    setIdEdition(null);
  }

  function enregistrer() {
    const nom = libelle.trim();
    const saisie = montant.trim().replace(',', '.');
    if (!nom) {
      setErreur('Le libellé est obligatoire.');
      return;
    }
    if (!saisie || !/^\d*\.?\d+$/.test(saisie) ||
        !Number.isFinite(Number(saisie)) || Number(saisie) <= 0) {
      setErreur('Saisissez un montant numérique strictement positif.');
      return;
    }
    if ((saisie.split('.')[1] || '').length > 2) {
      setErreur('Le montant doit avoir au maximum deux décimales.');
      return;
    }
    const valeur = Number(saisie);
    if (!Number.isSafeInteger(Math.round(valeur * 100))) {
      setErreur('Le montant est trop élevé.');
      return;
    }

    if (idEdition !== null) {
      setDepenses(ancienne => ancienne.map(d => d.id === idEdition
        ? { ...d, libelle: nom, montant: valeur, categorie } : d));
    } else {
      const nouvelle: Depense = {
        id: prochainId.current++, libelle: nom, montant: valeur,
        categorie, validee: false,
      };
      setDepenses(ancienne => [...ancienne, nouvelle]);
    }
    reinitialiser();
  }

  function changerStatut(id: number) {
    setDepenses(ancienne => ancienne.map(d => d.id === id
     ? { ...d, validee: !d.validee } : d));
  }

  function supprimer(id: number) {
    setDepenses(ancienne => ancienne.filter(d => d.id !== id));
    if (idEdition === id) reinitialiser();
  }

  function modifier(d: Depense) {
    setIdEdition(d.id);
    setLibelle(d.libelle);
    setMontant(String(d.montant));
    setCategorie(d.categorie);
    setErreur('');
  }

  return (
    <SafeAreaView style={styles.ecran}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          data={visibles}
          keyExtractor={item => String(item.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.contenu}
          ListHeaderComponent={
            <View>
              <Text style={styles.titre}>CampusBudget</Text>
              <Text style={styles.sousTitre}>Mes dépenses étudiantes</Text>
              <View style={styles.carte}>
                <Text>Nombre de dépenses : {depenses.length}</Text>
                <Text style={styles.total}>Total : {argent(total)}</Text>
                <Text>Montant validé : {argent(totalValide)}</Text>
                <Text>Montant en attente : {argent(totalAttente)}</Text>
                <Text style={[styles.budget, reste < 0 && styles.erreur]}>
                  {reste < 0 ? `Budget dépassé de ${argent(-reste)}` : `Budget restant : ${argent(reste)}`}
                </Text>
              </View>
              <View style={styles.carte}>
                <Text style={styles.section}>{idEdition === null ? 'Nouvelle dépense' : 'Modifier la dépense'}</Text>
                <TextInput style={styles.champ} placeholder="Libellé" value={libelle}
                  onChangeText={setLibelle} placeholderTextColor="#64748b" />
                <TextInput style={styles.champ} placeholder="Montant (MAD)" value={montant}
                  onChangeText={setMontant} keyboardType="decimal-pad" placeholderTextColor="#64748b" />
                <Text style={styles.label}>Catégorie</Text>
                <View style={styles.ligne}>
                  {categories.map(c => (
                    <Pressable key={c} onPress={() => setCategorie(c)}
                      style={[styles.choix, categorie === c && styles.actif]}>
                      <Text style={categorie === c ? styles.blanc : styles.texteChoix}>{c}</Text>
                    </Pressable>
                  ))}
                </View>
                {!!erreur && <Text style={styles.erreur}>{erreur}</Text>}
                <Pressable style={styles.principal} onPress={enregistrer}>
                  <Text style={styles.blanc}>{idEdition === null ? 'Ajouter' : 'Enregistrer'}</Text>
                </Pressable>
                {idEdition !== null && (
                  <Pressable style={styles.choix} onPress={reinitialiser}>
                    <Text style={styles.texteChoix}>Annuler</Text>
                  </Pressable>
                )}
              </View>
              <View style={styles.ligne}>
                {(['Toutes', 'En attente'] as Filtre[]).map(f => (
                  <Pressable key={f} onPress={() => setFiltre(f)}
                    style={[styles.choix, filtre === f && styles.actif]}>
                    <Text style={filtre === f ? styles.blanc : styles.texteChoix}>{f}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.carte}>
              <Text style={styles.section}>{item.libelle} : {argent(item.montant)}</Text>
              <Text style={{ color: item.validee ? '#15803d' : '#92400e' }}>
                {item.categorie} | {item.validee ? 'Validée' : 'En attente'}
              </Text>
              <View style={styles.ligne}>
                <Pressable style={[styles.action, styles.vert]} onPress={() => changerStatut(item.id)}>
                  <Text style={styles.blanc}>{item.validee ? 'Remettre en attente' : 'Valider'}</Text>
                </Pressable>
                <Pressable style={[styles.action, styles.actif]} onPress={() => modifier(item)}>
                  <Text style={styles.blanc}>Modifier</Text>
                </Pressable>
                <Pressable style={[styles.action, styles.rouge]} onPress={() => supprimer(item.id)}>
                  <Text style={styles.blanc}>Supprimer</Text>
                </Pressable>
              </View>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.vide}>
            {depenses.length === 0 ? 'Aucune dépense enregistrée.' : 'Aucune dépense en attente.'}
          </Text>}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: '#eef2f7', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0 },
  contenu: { padding: 14, paddingBottom: 30 },
  titre: { fontSize: 28, fontWeight: 'bold', color: '#123b78', textAlign: 'center' },
  sousTitre: { textAlign: 'center', color: '#475569', marginBottom: 12 },
  carte: { backgroundColor: '#fff', padding: 12, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#dbe3ef' },
  total: { fontSize: 20, fontWeight: 'bold', color: '#123b78', marginVertical: 3 },
  budget: { fontWeight: 'bold', color: '#15803d', marginTop: 5 },
  section: { fontSize: 16, fontWeight: 'bold', color: '#172554', marginBottom: 5 },
  champ: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 9, marginBottom: 8, color: '#172554' },
  label: { fontWeight: '600', color: '#334155' },
  ligne: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 5 },
  choix: { flexGrow: 1, backgroundColor: '#e2e8f0', padding: 9, borderRadius: 7, alignItems: 'center' },
  actif: { backgroundColor: '#17468b' },
  principal: { backgroundColor: '#17468b', borderRadius: 8, padding: 11, alignItems: 'center', marginVertical: 5 },
  blanc: { color: '#fff', fontWeight: '600', textAlign: 'center', fontSize: 12 },
  texteChoix: { color: '#172554', fontWeight: '600', fontSize: 13 },
  action: { flexGrow: 1, padding: 8, borderRadius: 7, alignItems: 'center' },
  vert: { backgroundColor: '#15803d' },
  rouge: { backgroundColor: '#b91c1c' },
  erreur: { color: '#b91c1c', fontWeight: 'bold', marginVertical: 4 },
  vide: { textAlign: 'center', color: '#475569', padding: 20 },
});
