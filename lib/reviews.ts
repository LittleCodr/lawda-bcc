export interface ReviewItem {
  id: string;
  author: string;
  rating: number;
  title: string;
  comment: string;
  createdAt?: string;
}

export interface NewReview {
  productHandle: string;
  productTitle?: string;
  author: string;
  rating: number;
  title: string;
  comment: string;
}

/** The small Firestore client, fetched only when reviews are read or written. */
async function store() {
  const [sdk, { app }] = await Promise.all([import("firebase/firestore/lite"), import("./firebase-app")]);
  return { sdk, reviews: sdk.collection(sdk.getFirestore(app), "reviews") };
}

export async function fetchReviews(handle: string): Promise<ReviewItem[]> {
  const { sdk, reviews } = await store();
  const snap = await sdk.getDocs(sdk.query(reviews, sdk.where("productHandle", "==", handle)));
  return snap.docs.map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      author: String(d.author || "Verified Collector"),
      rating: Number(d.rating) || 5,
      title: String(d.title || ""),
      comment: String(d.comment || ""),
      createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toLocaleDateString("en-IN") : undefined,
    };
  });
}

export async function saveReview(review: NewReview): Promise<ReviewItem> {
  const { sdk, reviews } = await store();
  const { id } = await sdk.addDoc(reviews, { ...review, createdAt: sdk.serverTimestamp() });
  const { author, rating, title, comment } = review;
  return { id, author, rating, title, comment, createdAt: "Just now" };
}
