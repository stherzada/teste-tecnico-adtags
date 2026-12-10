interface ICardAccountProps {
  id: number;
  name: string;
  description: string;
  selectedId?: number | null;
  handleEditAccount: (id: number, name: string, description: string) => void;
  editModal?: (id: number, name: string, description: string) => void;
  handleDeleteAccount?: (id: number) => void;
}

interface IFormProps {
  id?: number;
  name: string;
  description: string;
}
