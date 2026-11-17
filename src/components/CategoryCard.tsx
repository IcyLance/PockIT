import { useState, useEffect } from "react";

type Category = {
  name: string;
  target: number;
};

function CategoryCard({ category }: { category: Category }) {
  const [spent, setSpent] = useState(0);

  useEffect(() => {
    setSpent(250); // temporary test value
    // fetch(`/api/sum-transactions?search=${category.name}`)
    //     .then(res => res.json())
    //     .then(data => setspent(data.sum))
  }, [category.name]);

  const value =
    category.target > 0
      ? Math.min(100, Math.round((spent / category.target) * 100))
      : 0;

  return (
    <div
      className="category-card"
      style={{ padding: "10px", margin: "5px", backgroundColor: "#4b4b4b8c" }}
    >
      <div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <p>{category.name}</p>
          <p>${category.target}</p>
        </div>
      </div>
      <div className="category-progress-bar">
        <progress value={value} max={100}>
          {spent}
        </progress>
      </div>
    </div>
  );
}

export default CategoryCard;
