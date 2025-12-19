

export interface ProductTreeNode {
  id: string;
  name: string;
  image?: string;
  children?: ProductTreeNode[];
}

export const productTree: ProductTreeNode[] = [
  {
    id: "cat-1",
    name: "Cara",
    image: "https://images.unsplash.com/photo-1550281378-521929a11c42?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHw5fHxtYWtldXAlMjBmb3VuZGF0aW9ufGVufDB8fHx8MTc2MjY1NjU3OXww&ixlib=rb-4.1.0&q=80&w=400&h=300&fit=crop",
    children: [
      { id: "sub-1-1", name: "Accesorios" },
      { id: "sub-1-2", name: "Bases" },
      { id: "sub-1-3", name: "Bronceador" },
      { id: "sub-1-4", name: "Brochas" },
      { id: "sub-1-5", name: "Esponja" },
      { id: "sub-1-6", name: "Correctores" },
      { id: "sub-1-7", name: "Contorno" },
      { id: "sub-1-8", name: "Cuidado de Piel" },
      { id: "sub-1-9", name: "Fijadores" },
      { id: "sub-1-10", name: "Iluminadores" },
    ],
  },
  {
    id: "cat-2",
    name: "Ojos",
    image: "https://images.unsplash.com/photo-1581273154768-0a9a16887d2a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHw1fHxleWVzaGFkb3clMjBwYWxldHRlfGVufDB8fHx8MTc2MjU1NjI0NHww&ixlib=rb-4.1.0&q=80&w=400&h=300&fit=crop",
    children: [
      { id: "sub-2-1", name: "Sombras" },
      { id: "sub-2-2", name: "Pestañas" },
      { id: "sub-2-3", name: "Delineador de Ojos" },
      { id: "sub-2-4", name: "Cejas" },
      { id: "sub-2-5", name: "Mascara" },
    ],
  },
  {
    id: "cat-3",
    name: "Labios",
    image: "https://images.unsplash.com/photo-1512495967160-4e815a64fba6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwzfHxsaXF1aWQlMjBsaXBzdGlja3xlbnwwfHx8fDE3NjI2NTY1Nzh8MA&ixlib=rb-4.1.0&q=80&w=400&h=300&fit=crop",
    children: [
      { id: "sub-3-1", name: "Labiales" },
      { id: "sub-3-2", name: "Brillos" },
      { id: "sub-3-3", name: "Balsamos" },
      { id: "sub-3-4", name: "Delineador de Labios" },
    ],
  },
   {
    id: "cat-4",
    name: "Uñas",
    image: "https://images.unsplash.com/photo-1604333072299-b97c88a8570c?w=400&h=300&fit=crop",
    children: [
      { id: "sub-4-1", name: "Esmalte de Uñas" },
    ],
  },
  {
    id: "cat-5",
    name: "Cabello",
    image: "https://images.unsplash.com/photo-1599351431352-73a3d2458373?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwxfHxoYWlyJTIwY2FyZSUyMHByb2R1Y3RzfGVufDB8fHx8MTc2Mjg1NzQyMHww&w=400&h=300&fit=crop",
    children: [
      { id: "sub-5-1", name: "Cuidado del Cabello" },
      { id: "sub-5-2", name: "Accesorios para el Cabello" },
    ],
  },
];
