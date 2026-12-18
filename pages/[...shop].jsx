import Store, { getServerSideProps as catalog } from "./index";
export function getServerSideProps({ params: { shop } }) {
  const result = catalog(),
    [view, key] = shop;
  const ok =
    shop.length === 1
      ? [
          "showroom",
          "search",
          "wishlist",
          "customize",
          "creators",
          "account",
          "tracking",
          "admin",
        ].includes(view)
      : shop.length === 2 &&
        (view === "products"
          ? result.props.products.some((p) => p.key === key)
          : view === "collections" &&
            ["kids", "garments", "books", "prints", "bullion"].includes(key));
  if (!ok) return { notFound: true };
  return { props: { ...result.props, view, slug: key || "" } };
}
export default Store;
