// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract ComicStorage {
    address public admin;

    modifier onlyAdmin() {
        require(msg.sender == admin, "Not admin");
        _;
    }

    // ======================= STRUCT =========================
    struct Comic {
        uint256 id;
        address owner;
        string title;
        string coverCID;
        uint256 price;
        bool isPublished;
    }

    struct Chapter {
        uint256 chapterOrder;
        string chapterTitle;
        string[] pageCIDs;
    }

    // ======================= STATE =========================
    uint256 public comicCounter;
    mapping(uint256 => Comic) private comics;
    mapping(uint256 => Chapter[]) private chaptersByComic;

    // ======================= EVENTS =========================
    event ComicCreated(uint256 indexed comicId, address indexed owner, string title);
    event ChapterAdded(uint256 indexed comicId, uint256 indexed chapterOrder);
    event AdminTransferred(address indexed oldAdmin, address indexed newAdmin);

    // ======================= CONSTRUCTOR ====================
    constructor() {
        admin = msg.sender;
        comicCounter = 1;
    }

    // ======================= ADMIN FUNCTIONS =================
    function transferAdminship(address newAdmin) external onlyAdmin {
        require(newAdmin != address(0), "Zero address");
        emit AdminTransferred(admin, newAdmin);
        admin = newAdmin;
    }

    // ======================= CREATE COMIC ====================
    function createComic(
        string calldata title,
        address realOwner,
        string calldata coverCID,
        uint256 price
    ) external onlyAdmin returns (uint256) {
        require(realOwner != address(0), "Invalid owner");
        require(bytes(title).length > 0, "Empty title");
        require(bytes(coverCID).length > 0, "Empty CID");
        require(price > 0, "Invalid price");

        uint256 newId = comicCounter;
        comics[newId] = Comic({
            id: newId,
            owner: realOwner,
            title: title,
            coverCID: coverCID,
            price: price,
            isPublished: true
        });

        comicCounter++;
        emit ComicCreated(newId, realOwner, title);
        return newId;
    }

    // ======================= ADD CHAPTER =====================
    function addChapter(
        uint256 comicId,
        uint256 chapterOrder,
        string calldata chapterTitle,
        string[] calldata pageCIDs
    ) external onlyAdmin {
        require(comics[comicId].id != 0, "Comic not found");
        require(chapterOrder > 0, "Invalid order");
        require(bytes(chapterTitle).length > 0, "Empty title");
        require(pageCIDs.length > 0, "Empty pages");

        chaptersByComic[comicId].push(
            Chapter({
                chapterOrder: chapterOrder,
                chapterTitle: chapterTitle,
                pageCIDs: pageCIDs
            })
        );

        emit ChapterAdded(comicId, chapterOrder);
    }

    // ======================= VIEW FUNCTIONS ==================
    function getComic(uint256 comicId)
        external
        view
        returns (
            uint256 id,
            address owner,
            string memory title,
            string memory coverCID,
            uint256 price,
            bool isPublished
        )
    {
        Comic storage comic = comics[comicId];
        require(comic.id != 0, "Comic not found");
        return (
            comic.id,
            comic.owner,
            comic.title,
            comic.coverCID,
            comic.price,
            comic.isPublished
        );
    }

    function getChapters(uint256 comicId) external view returns (Chapter[] memory) {
        require(comics[comicId].id != 0, "Comic not found");
        return chaptersByComic[comicId];
    }

    // ======================= UPDATE STATUS ==================
    function setPublished(uint256 comicId, bool published) external onlyAdmin {
        require(comics[comicId].id != 0, "Comic not found");
        comics[comicId].isPublished = published;
    }
}
